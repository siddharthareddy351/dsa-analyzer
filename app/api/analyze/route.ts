import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// 1. SIMPLE IN-MEMORY RATE LIMITER
const rateLimitMap = new Map<string, { count: number, resetTime: number }>();
const MAX_REQUESTS = 5; 
const WINDOW_MS = 60 * 1000; 

// 2. PISTON API LANGUAGE MAPPING (Added C support)
const PISTON_MAP: Record<string, { lang: string, version: string }> = {
  c: { lang: "c", version: "10.2.0" },
  cpp: { lang: "c++", version: "10.2.0" },
  python: { lang: "python", version: "3.10.0" },
  java: { lang: "java", version: "15.0.2" },
  javascript: { lang: "javascript", version: "16.3.0" },
  typescript: { lang: "typescript", version: "5.0.3" }
};

export async function POST(req: Request) {
  try {
    // --- RATE LIMIT CHECK ---
    const ip = req.headers.get('x-forwarded-for') || 'anonymous';
    const now = Date.now();
    const userLimit = rateLimitMap.get(ip);

    if (userLimit && now < userLimit.resetTime) {
      if (userLimit.count >= MAX_REQUESTS) {
        return NextResponse.json({ error: "Rate limit exceeded. Please wait 60 seconds." }, { status: 429 });
      }
      userLimit.count++;
    } else {
      rateLimitMap.set(ip, { count: 1, resetTime: now + WINDOW_MS });
    }

    const body = await req.json();
    const { code, language } = body;

    // --- LIVE CODE EXECUTION ---
    let rawExecutionOutput = "Code execution skipped or language unsupported.";
    try {
      const pistonLang = PISTON_MAP[language];
      if (pistonLang) {
        const pistonRes = await fetch('https://emkc.org/api/v2/piston/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: pistonLang.lang,
            version: pistonLang.version,
            files: [{ content: code }]
          })
        });
        const pistonData = await pistonRes.json();
        rawExecutionOutput = pistonData.run?.output || pistonData.compile?.output || "Executed successfully with no terminal output.";
        
        if (rawExecutionOutput.length > 1000) {
          rawExecutionOutput = rawExecutionOutput.substring(0, 1000) + "\n...[Output Truncated]";
        }
      }
    } catch (e) {
      console.error("Piston API Execution failed:", e);
      rawExecutionOutput = "Failed to connect to execution server.";
    }

    // --- AI ANALYSIS WITH CONTEXT ---
    const systemPrompt = `
      You are a strict, senior FAANG technical interviewer. Analyze the provided ${language} code snippet.
      
      CRITICAL: I have actually executed the user's code on a secure server. Here is the exact terminal output:
      <terminal_output>
      ${rawExecutionOutput}
      </terminal_output>
      
      First, auto-detect the likely algorithm problem title and difficulty.
      Then, factor the terminal output into your analysis (e.g., if it threw an error, point it out. If it ran perfectly, praise it).
      
      You MUST return a valid JSON object matching exactly this schema:

      {
        "problemTitle": "Auto-detected problem title",
        "difficulty": "Easy, Medium, or Hard",
        "executionSummary": "A 1-sentence summary of what happened when the code actually ran.",
        "metrics": {
          "runtime": "Estimated string (e.g., '45ms')",
          "runtimePercentile": estimated number 1-99,
          "memory": "Estimated string (e.g., '42.1MB')",
          "memoryPercentile": estimated number 1-99,
          "testCasesPassed": estimated number,
          "totalTestCases": estimated number
        },
        "approach": {
          "current": "Name of the user's approach",
          "suggested": "Name of the optimal approach",
          "explanation": "Detailed explanation of the tradeoffs."
        },
        "complexity": {
          "time": "Big O notation",
          "space": "Big O notation",
          "timeExplanation": "Why this time complexity?",
          "spaceExplanation": "Why this space complexity?"
        },
        "interviewFeedback": {
          "strengths": ["string", "string"],
          "weaknesses": ["string", "string"],
          "overallComments": "Your final verdict as an interviewer."
        },
        "patterns": ["Array of detected algorithm patterns"],
        "edgeCases": ["Array of potential edge cases"]
      }
    `;

    const userPrompt = `${systemPrompt}\n\nHere is the code to analyze:\n\n${code}`;
    const modelsToTry = ["gemini-3.1-flash", "gemini-3.1-flash-lite", "gemini-2.5-flash"];
    let responseText = "";

    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName, generationConfig: { responseMimeType: "application/json", temperature: 0.2 } });
        const result = await model.generateContent(userPrompt);
        responseText = result.response.text();
        break; 
      } catch (error: any) {
        if (modelName === modelsToTry[modelsToTry.length - 1]) throw new Error("All models overloaded.");
      }
    }

    if (!responseText) throw new Error("Empty AI response.");

    responseText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const reportData = JSON.parse(responseText);
    
    reportData.rawExecutionOutput = rawExecutionOutput;
    
    return NextResponse.json(reportData);

  } catch (error: any) {
    console.error("AI Analysis Error:", error);
    if (error.message?.includes("Rate limit")) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    return NextResponse.json({ error: "Failed to generate AI analysis." }, { status: 500 });
  }
}