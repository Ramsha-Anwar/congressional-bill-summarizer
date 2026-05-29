"use client";

import { useState, useEffect, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { Canvas } from "@react-three/fiber";
import MetricsChart from "@/components/MetricsChart";
import HistorySidebar from "@/components/HistorySidebar";
import { summarizeBill, checkHealth, SummarizeResponse } from "@/lib/api";
import { saveSummary, getSummaries, deleteSummary, SummaryRecord } from "@/app/actions/history";
import Link from "next/link";
import { logout } from "@/app/auth/actions";
import { IconSettings, IconLogout } from "@tabler/icons-react";

// Dynamic client-side scene loading to prevent Next.js SSR hydration warnings
const Scene = dynamic(() => import("@/components/Scene"), { ssr: false });

// ---------------------------------------------------------------------------
// Typewriter Hook
// ---------------------------------------------------------------------------
function useTypewriter(text: string, speed: number = 20) {
  const [state, setState] = useState({ source: "", value: "" });

  useEffect(() => {
    let index = 0;

    const interval = setInterval(() => {
      index += 1;
      setState({ source: text, value: text.slice(0, index) });
      if (index >= text.length) clearInterval(interval);
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return state.source === text ? state.value : "";
}

export default function Dashboard() {
  const [inputText, setInputText] = useState("");
  const [maxLength, setMaxLength] = useState(256);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SummarizeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isServerUp, setIsServerUp] = useState<boolean | null>(null);

  // History state
  const [historyItems, setHistoryItems] = useState<SummaryRecord[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const typedSummary = useTypewriter(result?.summary || "");

  const loadHistory = async () => {
    const { data } = await getSummaries();
    setHistoryItems(data);
  };

  // Check server health on mount
  useEffect(() => {
    checkHealth().then(setIsServerUp);
  }, []);

  // Load history on mount
  useEffect(() => {
    let isMounted = true;
    void getSummaries().then(({ data }) => {
      if (isMounted) setHistoryItems(data);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async () => {
    if (inputText.trim().length < 50) return;
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await summarizeBill({ text: inputText, max_length: maxLength });
      setResult(response);

      // Save to database in the background
      const saveResult = await saveSummary({
        original_text: inputText,
        summary_text: response.summary,
        processing_time_ms: response.latency_ms,
        confidence_score: response.bertscore ? Math.round(response.bertscore * 100) : undefined,
        model_version: response.model_version,
      });

      if (!saveResult.error) {
        // Refresh history list
        loadHistory();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectHistory = (summary: SummaryRecord) => {
    setInputText(summary.original_text);
    setResult({
      summary: summary.summary_text,
      rouge_l: 0,
      bertscore: summary.confidence_score ? summary.confidence_score / 100 : 0,
      latency_ms: summary.processing_time_ms || 0,
      model_version: summary.model_version || "history",
    });
    setError(null);
    // Close sidebar on mobile
    if (window.innerWidth < 1024) {
      setIsHistoryOpen(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    // Optimistic removal from UI
    setHistoryItems((prev) => prev.filter((s) => s.id !== id));
    await deleteSummary(id);
  };

  const isDisabled = isLoading || inputText.trim().length < 50;
  const MAX_CHARS = 5000;

  return (
    <div className="min-h-screen bg-[#080810] text-white flex flex-col font-sans relative overflow-hidden">
      {/* History Sidebar */}
      <HistorySidebar
        summaries={historyItems}
        onSelect={handleSelectHistory}
        onDelete={handleDeleteHistory}
        isOpen={isHistoryOpen}
        onToggle={() => setIsHistoryOpen(!isHistoryOpen)}
      />

      {/* 3D Background Scene (Dynamic Visual Continuity) */}
      <div className="absolute inset-0 z-0 opacity-25 pointer-events-none">
        <Canvas camera={{ position: [0, 0, 16], fov: 60 }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <Scene isCompressing={isLoading} />
          </Suspense>
        </Canvas>
      </div>

      {/* Subtle Grid Overlay */}
      <div 
        className="absolute inset-0 z-0 opacity-15 pointer-events-none" 
        style={{ backgroundImage: "linear-gradient(#444 1px, transparent 1px), linear-gradient(90deg, #444 1px, transparent 1px)", backgroundSize: "40px 40px" }}
      ></div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-8 py-5 border-b border-white/10 bg-black/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-2xl font-bold tracking-tight text-white hover:text-blue-400 transition-colors">
            Bill<span className="text-blue-500">Summarizer</span>
          </Link>
          <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-400 rounded-full">v2.0</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-zinc-400 hidden md:inline">Powered by mT5</span>
          {isServerUp === false && (
            <span className="px-3 py-1 text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30 rounded-md flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span> Offline
            </span>
          )}
          {isServerUp === true && (
            <span className="px-3 py-1 text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-md flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Online
            </span>
          )}
          <div className="h-4 w-px bg-white/10 mx-2"></div>
          <Link href="/dashboard/settings" className="text-zinc-400 hover:text-white transition-colors flex items-center gap-1 text-sm">
            <IconSettings className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </Link>
          <form action={logout}>
            <button type="submit" className="text-zinc-400 hover:text-red-400 transition-colors flex items-center gap-1 text-sm">
              <IconLogout className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </form>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="relative z-10 flex-1 flex flex-col lg:flex-row max-w-[1600px] w-full mx-auto p-6 gap-6">
        
        {/* Left Pane: Input */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 flex flex-col bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl shadow-2xl"
        >
          <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/[0.01]">
            <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-widest flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              Source Document
            </h2>
            <span className="text-xs text-zinc-500">{inputText.length} / {MAX_CHARS}</span>
          </div>
          
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value.slice(0, MAX_CHARS))}
            placeholder="Paste the full Congressional bill text here..."
            className="flex-1 w-full bg-transparent p-6 text-sm text-zinc-200 placeholder-zinc-600 resize-none focus:outline-none focus:ring-inset focus:ring-2 focus:ring-blue-500/20 transition-all leading-relaxed"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          />

          <div className="p-4 border-t border-white/10 bg-black/20 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <label className="text-xs text-zinc-400 flex items-center gap-2">
                Max Length: <span className="text-white font-mono">{maxLength}</span>
              </label>
              <input type="range" min={50} max={512} value={maxLength} onChange={(e) => setMaxLength(Number(e.target.value))} className="w-32 accent-blue-500" />
            </div>
            
            <button
              onClick={handleSubmit}
              disabled={isDisabled}
              className={`px-8 py-3 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center gap-2 ${
                isLoading ? "bg-blue-600/50 text-white cursor-wait" : isDisabled ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" : "bg-blue-600 text-white hover:bg-blue-500 hover:shadow-[0_0_20px_rgba(37,99,235,0.4)]"
              }`}
            >
              {isLoading ? (
                <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg> Processing...</>
              ) : "Generate Summary"}
            </button>
          </div>
        </motion.div>

        {/* Right Pane: Output & Metrics */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-[0.8] flex flex-col gap-6"
        >
          {/* Summary Box */}
          <div className="flex-1 flex flex-col bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl shadow-2xl relative">
            {isLoading && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#080810]/80 backdrop-blur-sm">
                <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                <p className="text-blue-400 font-mono text-sm animate-pulse">Running mT5 Transformer...</p>
              </div>
            )}
            
            <div className="px-6 py-4 border-b border-white/10 bg-white/[0.01]">
              <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-widest flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                AI Summary
              </h2>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto">
              {!result && !error && !isLoading && (
                <div className="h-full flex flex-col items-center justify-center text-zinc-600">
                  <svg className="w-12 h-12 mb-3 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                  <p className="text-sm">Summary will appear here</p>
                </div>
              )}
              
              {error && <p className="text-red-400 text-sm">{error}</p>}
              
              {result && (
                <p className="text-lg text-zinc-100 leading-loose" style={{ fontFamily: "'Inter', sans-serif" }}>
                  {typedSummary}
                  {typedSummary.length < result.summary.length && <span className="inline-block w-2 h-5 bg-blue-500 animate-pulse ml-1 align-middle"></span>}
                </p>
              )}
            </div>
          </div>

          {/* Metrics Area */}
          <AnimatePresence>
            {result && !isLoading && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 backdrop-blur-xl"
              >
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-4">Quality Metrics</h3>
                <MetricsChart rouge_l={result.rouge_l} bertscore={result.bertscore} latency_ms={result.latency_ms} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

      </main>
    </div>
  );
}
