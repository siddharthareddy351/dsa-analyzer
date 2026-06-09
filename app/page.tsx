'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Editor } from '@monaco-editor/react';
import { CheckCircle2, Clock, Cpu, BrainCircuit, Code2, AlertTriangle, Lightbulb, Play, Terminal, ArrowLeft, Sparkles, History, Trash2, Building2 } from 'lucide-react';

function GlowCard({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay, ease: "easeOut" }} className={`relative group rounded-2xl bg-surface border border-border p-6 overflow-hidden ${className}`}>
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
    "Compiling code on remote server...", 
    "Analyzing execution footprint...", 
    "Cross-referencing interview databases...",
    "Evaluating time and space complexity...",
    "Generating interviewer feedback..."
  ];

  useEffect(() => {
    const timer = setInterval(() => setCurrentStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center min-h-[60vh] w-full max-w-md mx-auto">
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }} className="w-16 h-16 border-4 border-ai border-t-transparent rounded-full mb-8 shadow-[0_0_15px_rgba(139,92,246,0.5)]" />
      <div className="bg-surface border border-border rounded-xl p-6 w-full shadow-2xl">
        <div className="flex items-center gap-2 text-gray-400 mb-4 pb-4 border-b border-border"><Terminal className="w-4 h-4" /><span className="text-sm font-mono">Analysis Runtime</span></div>
        <div className="space-y-2 font-mono text-sm">
          <AnimatePresence>
            {steps.slice(0, currentStep + 1).map((step, index) => (
              <motion.div key={step} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className={index === currentStep ? "text-ai-glow" : "text-gray-500"}>&gt; {step}</motion.div>
            ))}
          </AnimatePresence>
          <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} className="inline-block w-2 h-4 bg-ai-glow ml-1 align-middle" />
        </div>
      </div>
    </motion.div>
  );
}

export default function App() {
  const [view, setView] = useState<'submit' | 'loading' | 'report'>('submit');
  const [language, setLanguage] = useState('python'); 
  const [code, setCode] = useState('def two_sum(nums, target):\n    # Write your code here...\n    return []\n');
  const [reportData, setReportData] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    const savedHistory = localStorage.getItem('dsa_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, []);

  const handleAnalyze = async () => {
    setView('loading');
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }) 
      });

      const data = await response.json();
      
      if (!response.ok) {
        alert(data.error || "Analysis failed");
        setView('submit');
        return;
      }
      
      setReportData(data);
      setView('report');

      const historyItem = { id: Date.now(), date: new Date().toLocaleDateString(), language, code, reportData: data };
      const newHistory = [historyItem, ...history].slice(0, 200);
      setHistory(newHistory);
      
      try {
        localStorage.setItem('dsa_history', JSON.stringify(newHistory));
      } catch (e: any) {
        if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
          alert("Your browser's local storage is full! Please clear some older analyses from the sidebar to save new ones.");
        }
      }

    } catch (error) {
      console.error("Error:", error);
      alert("Network error occurred.");
      setView('submit'); 
    }
  };

  const loadHistoryItem = (item: any) => {
    setLanguage(item.language);
    setCode(item.code);
    setReportData(item.reportData);
    setView('report');
  };

  const deleteHistoryItem = (e: React.MouseEvent, id: number) => {
    e.stopPropagation(); 
    const newHistory = history.filter(item => item.id !== id);
    setHistory(newHistory);
    localStorage.setItem('dsa_history', JSON.stringify(newHistory));
  };

  const clearAllHistory = () => {
    if (confirm("Are you sure you want to delete all past analyses?")) {
      setHistory([]);
      localStorage.removeItem('dsa_history');
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-gray-100 font-sans selection:bg-ai/30 selection:text-white">
      
      <aside className="w-64 border-r border-border bg-surface p-4 hidden lg:flex flex-col">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-ai-glow" /> History
          </h2>
          {history.length > 0 && (
            <button onClick={clearAllHistory} className="text-xs text-red-400 hover:text-red-300 transition-colors">
              Clear All
            </button>
          )}
        </div>
        
        <p className="text-xs text-gray-500 mb-3">{history.length} / 200 saved</p>
        
        <div className="space-y-3 overflow-y-auto flex-1 pr-2 custom-scrollbar">
          {history.length === 0 ? (
             <p className="text-sm text-gray-500 text-center mt-10">No past analyses found.</p>
          ) : (
            history.map((item) => (
              <div 
                key={item.id} 
                onClick={() => loadHistoryItem(item)} 
                className="relative p-3 rounded-lg border border-border bg-background hover:border-ai/50 cursor-pointer transition-all group overflow-hidden"
              >
                <div className="flex justify-between items-start mb-1 pr-6">
                  <span className="text-sm font-semibold text-white truncate">{item.reportData.problemTitle}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-gray-500">
                  <span className="uppercase">{item.language}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${item.reportData.difficulty === 'Easy' ? 'bg-green-500/10 text-green-400' : item.reportData.difficulty === 'Hard' ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-400'}`}>
                    {item.reportData.difficulty}
                  </span>
                </div>
                <button 
                  onClick={(e) => deleteHistoryItem(e, item.id)}
                  className="absolute top-0 right-0 h-full px-2 bg-gradient-to-l from-surface via-surface to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-gray-500 hover:text-red-400"
                  title="Delete analysis"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto h-screen">
        
        {view === 'submit' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 md:p-8 max-w-6xl mx-auto h-full flex flex-col">
            <header className="mb-8">
              <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">New Execution <Sparkles className="w-6 h-6 text-ai-glow" /></h1>
              <p className="text-gray-400">Select your language and paste your solution. Our AI handles the rest.</p>
            </header>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
              <div className="lg:col-span-2 rounded-2xl border border-border overflow-hidden flex flex-col bg-surface shadow-2xl">
                <div className="bg-elevated border-b border-border p-3 flex justify-between items-center">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                    <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50" />
                  </div>
                  <span className="text-xs text-gray-500 font-mono">sandbox.{language === 'cpp' ? 'cpp' : language === 'python' ? 'py' : language === 'c' ? 'c' : language === 'java' ? 'java' : 'ts'}</span>
                </div>
                <div className="flex-1">
                  <Editor height="100%" language={language} theme="vs-dark" value={code} onChange={(val) => setCode(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, fontFamily: 'var(--font-geist-mono)', padding: { top: 16 } }} />
                </div>
              </div>

              <div className="space-y-6">
                <GlowCard className="border-ai/30 shadow-[0_0_30px_rgba(139,92,246,0.05)]">
                  <div className="mb-6">
                    <label className="block text-sm text-gray-400 mb-2 font-medium">Programming Language</label>
                    <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full bg-background border border-border rounded-lg p-3 text-white focus:outline-none focus:border-ai transition-colors">
                      <option value="c">C</option>
                      <option value="cpp">C++</option>
                      <option value="python">Python</option>
                      <option value="java">Java</option>
                      <option value="javascript">JavaScript</option>
                      <option value="typescript">TypeScript</option>
                    </select>
                  </div>
                  <div className="p-4 bg-background border border-border rounded-lg mb-8">
                    <p className="text-sm text-gray-400 leading-relaxed flex items-start gap-2">
                      <Terminal className="w-4 h-4 mt-0.5 text-cyan-400 shrink-0" /> Code will be executed in a secure remote sandbox before AI evaluation.
                    </p>
                  </div>
                  <button onClick={handleAnalyze} className="w-full bg-ai hover:bg-ai-glow text-white font-semibold py-4 px-4 rounded-xl transition-all flex items-center justify-center gap-2 group shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_30px_rgba(168,85,247,0.5)]">
                    <Play className="w-5 h-5 group-hover:scale-110 transition-transform" /> Execute & Analyze
                  </button>
                </GlowCard>
              </div>
            </div>
          </motion.div>
        )}

        {view === 'loading' && <AIThinkingLoader />}

        {view === 'report' && reportData && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 md:p-8 max-w-6xl mx-auto space-y-8 pb-20">
            
            <button onClick={() => setView('submit')} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" /> New Execution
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
                  <Code2 className="w-4 h-4" /> Evaluated as <span className="text-white font-medium uppercase">{language}</span>
                </p>
              </div>
              <div className="bg-background border border-border px-4 py-2 rounded-lg text-sm text-gray-300 flex items-center gap-2 shadow-sm">
                 <Sparkles className="w-4 h-4 text-ai-glow" />
                 <span className="font-medium italic">{reportData.executionSummary}</span>
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GlowCard delay={0.2}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-400 font-medium flex items-center gap-2"><Clock className="w-4 h-4 text-cyan-400" /> Runtime Complexity</p>
                    <h3 className="text-3xl font-bold mt-2 text-white">{reportData.metrics?.runtime || "N/A"}</h3>
                    <p className="text-xs text-gray-500 mt-1 font-mono">Analyzed as {reportData.complexity?.time}</p>
                  </div>
                </div>
              </GlowCard>
              <GlowCard delay={0.3}>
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
                <GlowCard delay={0.4}>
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

                <GlowCard delay={0.5}>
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
                
                {reportData.companies && reportData.companies.length > 0 && (
                  <GlowCard delay={0.55}>
                    <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-blue-400" /> Frequently Asked By
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {reportData.companies.map((company: any, i: number) => (
                        <div key={i} className="flex items-center gap-2 px-3 py-2 bg-background border border-border rounded-lg shadow-sm transition-transform hover:-translate-y-0.5">
                          <img 
                            src={`https://logo.clearbit.com/${company.domain}`} 
                            alt={company.name} 
                            className="w-5 h-5 rounded-sm object-contain bg-white"
                            onError={(e) => { 
                              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${company.name}&background=333&color=fff&size=64`; 
                            }} 
                          />
                          <span className="text-sm font-medium text-gray-300">{company.name}</span>
                        </div>
                      ))}
                    </div>
                  </GlowCard>
                )}

                <GlowCard delay={0.6}>
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Detected Patterns</h3>
                  <div className="flex flex-wrap gap-2">
                    {reportData.patterns?.map((pattern: string) => <PatternBadge key={pattern} label={pattern} />)}
                  </div>
                </GlowCard>

                <GlowCard delay={0.7}>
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

                <GlowCard delay={0.8} className="border-ai/30 shadow-[0_0_30px_rgba(139,92,246,0.05)]">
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
      </main>
    </div>
  );
}