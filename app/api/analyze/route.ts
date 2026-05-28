import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { code, language, problemTitle, difficulty } = body;

    const systemPrompt = `
      You are a strict, senior FAANG technical interviewer. Analyze the provided ${language} solution for the algorithm problem "${problemTitle}" (Difficulty: ${difficulty}).
      
      You MUST return a valid JSON object matching exactly this schema.

      {
        "problemTitle": "${problemTitle}",
        "difficulty": "${difficulty}",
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
          "explanation": "Detailed senior-level explanation of the tradeoffs."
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
        "edgeCases": ["Array of potential edge cases to watch out for"]
      }
    `;

    const userPrompt = `${systemPrompt}\n\nHere is the code to analyze:\n\n${code}`;
    
    // PRODUCTION FEATURE: Automatic Model Fallback
    // If one model is experiencing a 503 overload, it instantly tries the next one.
    const modelsToTry = ["gemini-3.1-flash", "gemini-3.1-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"];
    
    let responseText = "";

    for (const modelName of modelsToTry) {
      try {
        console.log(`Attempting analysis with: ${modelName}...`);
        
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: "application/json", 
            temperature: 0.2, 
          }
        });

        const result = await model.generateContent(userPrompt);
        responseText = result.response.text();
        
        console.log(`Success! ${modelName} completed the analysis.`);
        break; // If successful, break out of the loop!

      } catch (error: any) {
        console.warn(`[WARNING] ${modelName} failed:`, error.message);
        // If we have tried every model in the array and they ALL failed, throw the final error
        if (modelName === modelsToTry[modelsToTry.length - 1]) {
          throw new Error("All Gemini models are currently overloaded.");
        }
        // Otherwise, the loop just continues to the next model automatically
      }
    }

    if (!responseText) {
      throw new Error("AI returned an empty response.");
    }

    // Strip out markdown formatting if Gemini accidentally included it
    responseText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

    const reportData = JSON.parse(responseText);
    
    return NextResponse.json(reportData);

  } catch (error) {
    console.error("AI Analysis Final Error:", error);
    return NextResponse.json(
      { error: "Failed to generate AI analysis." }, 
      { status: 500 }
    );
  }
}