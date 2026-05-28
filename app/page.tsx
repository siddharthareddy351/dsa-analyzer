'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Editor } from '@monaco-editor/react';
import { CheckCircle2, Clock, Cpu, BrainCircuit, Code2, AlertTriangle, Lightbulb, Play, Terminal, ArrowLeft } from 'lucide-react';

// ==========================================
// 1. UI COMPONENTS
// ==========================================
function GlowCard({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      className={`relative group rounded-2xl bg-surface border border-border p-6 overflow-hidden ${className}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-ai/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

function PatternBadge({ label }: { label: string }) {
  return (
    <div className="px-3 py-1 text-sm font-medium rounded-full bg-ai/10 text-ai-glow border border-ai/20 shadow-[0_0_10px_rgba(139,92,246,0.1)] cursor-default transition-transform hover:scale-105">
      {label}
    </div>
  );
}

function AIThinkingLoader() {
  const [currentStep, setCurrentStep] = useState(0);
  const steps = [
    "Parsing solution and building AST...",
    "Sending logic to Gemini AI...",
    "Evaluating time and space complexity...",
    "Running edge case heuristics...",
    "Generating interviewer feedback..."
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center min-h-[60vh] w-full max-w-md mx-auto"
    >
      <motion.div 
        animate={{ rotate: 360 }} 
        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        className="w-16 h-16 border-4 border-ai border-t-transparent rounded-full mb-8 shadow-[0_0_15px_rgba(139,92,246,0.5)]"
      />
      <div className="bg-surface border border-border rounded-xl p-6 w-full shadow-2xl">
        <div className="flex items-center gap-2 text-gray-400 mb-4 pb-4 border-b border-border">
          <Terminal className="w-4 h-4" />
          <span className="text-sm font-mono">Analysis Runtime</span>
        </div>
        <div className="space-y-2 font-mono text-sm">
          <AnimatePresence>
            {steps.slice(0, currentStep + 1).map((step, index) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={index === currentStep ? "text-ai-glow" : "text-gray-500"}
              >
                &gt; {step}
              </motion.div>
            ))}
          </AnimatePresence>
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            className="inline-block w-2 h-4 bg-ai-glow ml-1 align-middle"
          />
        </div>
      </div>
    </motion.div>
  );
}

// ==========================================
// 2. MAIN APPLICATION
// ==========================================
export default function App() {
  const [view, setView] = useState<'submit' | 'loading' | 'report'>('submit');
  const [language, setLanguage] = useState('cpp');
  const [problemTitle, setProblemTitle] = useState('Linked List Cycle II');
  const [difficulty, setDifficulty] = useState('Medium');
  const [code, setCode] = useState('// Paste your C++ solution here...\n\nclass Solution {\npublic:\n    ListNode *detectCycle(ListNode *head) {\n        \n    }\n};');
  
  // This state holds the REAL data from Gemini
  const [reportData, setReportData] = useState<any>(null);

  const handleAnalyze = async () => {
    setView('loading');
    
    try {
      // Send the code to our backend API route
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, problemTitle, difficulty })
      });

      if (!response.ok) throw new Error("API failed");

      const data = await response.json();
      
      // Save the AI data and switch to the report view
      setReportData(data);
      setView('report');
    } catch (error) {
      console.error("Failed to fetch report:", error);
      alert("Something went wrong with the AI analysis. Check your terminal for errors.");
      setView('submit'); 
    }
  };

  return (
    <div className="min-h-screen bg-background text-gray-100 font-sans selection:bg-ai/30 selection:text-white">
      
      {/* VIEW 1: SUBMISSION FORM */}
      {view === 'submit' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 md:p-8 max-w-7xl mx-auto h-screen flex flex-col">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">New Analysis</h1>
            <p className="text-gray-400">Paste your solution below to get senior-level interview feedback.</p>
          </header>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
            {/* Editor Panel */}
            <div className="lg:col-span-2 rounded-2xl border border-border overflow-hidden flex flex-col bg-surface shadow-2xl">
              <div className="bg-elevated border-b border-border p-3 flex justify-between items-center">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                  <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50" />
                </div>
                <span className="text-xs text-gray-500 font-mono">solution.{language}</span>
              </div>
              <div className="flex-1">
                <Editor
                  height="100%"
                  language={language}
                  theme="vs-dark"
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{ minimap: { enabled: false }, fontSize: 14, fontFamily: 'var(--font-geist-mono)', padding: { top: 16 } }}
                />
              </div>
            </div>

            {/* Metadata Panel */}
            <div className="space-y-6">
              <GlowCard>
                <h3 className="text-lg font-semibold text-white mb-4">Submission Details</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Language</label>
                    <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full bg-background border border-border rounded-lg p-2 text-white focus:outline-none focus:border-ai">
                      <option value="cpp">C++</option>
                      <option value="python">Python</option>
                      <option value="typescript">TypeScript</option>
                      <option value="java">Java</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Problem Title</label>
                    <input type="text" value={problemTitle} onChange={(e) => setProblemTitle(e.target.value)} className="w-full bg-background border border-border rounded-lg p-2 text-white focus:outline-none focus:border-ai" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Difficulty</label>
                    <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full bg-background border border-border rounded-lg p-2 text-white focus:outline-none focus:border-ai">
                      <option value="Medium">Medium</option>
                      <option value="Easy">Easy</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                </div>

                <button onClick={handleAnalyze} className="w-full mt-8 bg-ai hover:bg-ai-glow text-white font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 group shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_30px_rgba(168,85,247,0.5)]">
                  <Play className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  Analyze Solution
                </button>
              </GlowCard>
            </div>
          </div>
        </motion.div>
      )}

      {/* VIEW 2: LOADING */}
      {view === 'loading' && <AIThinkingLoader />}

      {/* VIEW 3: DYNAMIC AI REPORT */}
      {view === 'report' && reportData && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 md:p-8 max-w-6xl mx-auto space-y-8">
          
          <button onClick={() => setView('submit')} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Editor
          </button>

          <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-border">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white flex items-center gap-3">
                {reportData.problemTitle}
                <span className="px-2 py-1 text-xs font-semibold rounded bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
                  {reportData.difficulty}
                </span>
              </h1>
              <p className="text-gray-400 mt-2 text-sm flex items-center gap-2">
                <Code2 className="w-4 h-4" /> {language.toUpperCase()} submission • Evaluated by Gemini AI
              </p>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GlowCard delay={0.1}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-400 font-medium flex items-center gap-2"><Clock className="w-4 h-4 text-cyan-400" /> Runtime Complexity</p>
                  <h3 className="text-3xl font-bold mt-2 text-white">{reportData.metrics?.runtime || "N/A"}</h3>
                  <p className="text-xs text-gray-500 mt-1 font-mono">Analyzed as {reportData.complexity?.time}</p>
                </div>
              </div>
            </GlowCard>
            <GlowCard delay={0.2}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-400 font-medium flex items-center gap-2"><Cpu className="w-4 h-4 text-ai-glow" /> Space Complexity</p>
                  <h3 className="text-3xl font-bold mt-2 text-white">{reportData.metrics?.memory || "N/A"}</h3>
                  <p className="text-xs text-gray-500 mt-1 font-mono">Analyzed as {reportData.complexity?.space}</p>
                </div>
              </div>
            </GlowCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <GlowCard delay={0.3}>
                <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                  <BrainCircuit className="w-5 h-5 text-ai-glow" /> Approach Analysis
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-background border border-border">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2 font-semibold">Your Approach</p>
                    <p className="font-medium text-white text-lg">{reportData.approach?.current}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-ai/5 border border-ai/20 shadow-[inset_0_0_20px_rgba(139,92,246,0.05)]">
                    <p className="text-xs text-ai-glow uppercase tracking-wider mb-2 font-semibold flex items-center gap-1">
                      <Lightbulb className="w-3 h-3" /> Optimal Approach
                    </p>
                    <p className="font-medium text-white text-lg">{reportData.approach?.suggested}</p>
                  </div>
                </div>
                <div className="p-4 bg-elevated rounded-lg border border-border">
                  <p className="text-gray-300 leading-relaxed text-sm">{reportData.approach?.explanation}</p>
                </div>
              </GlowCard>

              <GlowCard delay={0.4}>
                <h2 className="text-xl font-semibold text-white mb-4">Complexity Breakdown</h2>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1 p-4 bg-background border border-border rounded-lg">
                      <span className="block text-xs text-gray-500 mb-1">Time Analysis</span>
                      <p className="text-sm text-gray-300">{reportData.complexity?.timeExplanation}</p>
                    </div>
                    <div className="flex-1 p-4 bg-background border border-border rounded-lg">
                      <span className="block text-xs text-gray-500 mb-1">Space Analysis</span>
                      <p className="text-sm text-gray-300">{reportData.complexity?.spaceExplanation}</p>
                    </div>
                  </div>
                </div>
              </GlowCard>
            </div>

            <div className="space-y-6">
              <GlowCard delay={0.5}>
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Detected Patterns</h3>
                <div className="flex flex-wrap gap-2">
                  {reportData.patterns?.map((pattern: string) => <PatternBadge key={pattern} label={pattern} />)}
                </div>
              </GlowCard>

              <GlowCard delay={0.6}>
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-500" /> Edge Cases Checked
                </h3>
                <ul className="space-y-2">
                  {reportData.edgeCases?.map((edgeCase: string, i: number) => (
                    <li key={i} className="text-sm text-gray-400 flex items-start gap-2 bg-background p-2 rounded border border-border">
                      <span className="text-yellow-500 mt-0.5">•</span> {edgeCase}
                    </li>
                  ))}
                </ul>
              </GlowCard>

              <GlowCard delay={0.7} className="border-ai/30 shadow-[0_0_30px_rgba(139,92,246,0.05)]">
                <h3 className="text-lg font-semibold text-white mb-4">Interviewer Verdict</h3>
                <p className="text-sm text-gray-300 mb-6 italic border-l-2 border-ai/50 pl-3">"{reportData.interviewFeedback?.overallComments}"</p>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-success uppercase tracking-wider mb-2">Strengths</h4>
                    <ul className="space-y-2">
                      {reportData.interviewFeedback?.strengths?.map((str: string, i: number) => (
                        <li key={i} className="text-sm text-gray-300 flex items-start gap-2"><span className="text-success mt-0.5">+</span> {str}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2">
                    <h4 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">Areas to Improve</h4>
                    <ul className="space-y-2">
                      {reportData.interviewFeedback?.weaknesses?.map((weak: string, i: number) => (
                        <li key={i} className="text-sm text-gray-300 flex items-start gap-2"><span className="text-red-400 mt-0.5">-</span> {weak}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </GlowCard>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}