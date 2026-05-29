"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { SummaryRecord } from "@/app/actions/history";

interface HistorySidebarProps {
  summaries: SummaryRecord[];
  onSelect: (summary: SummaryRecord) => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function HistorySidebar({ summaries, onSelect, onDelete, isOpen, onToggle }: HistorySidebarProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeletingId(id);
    onDelete(id);
    // Reset after animation
    setTimeout(() => setDeletingId(null), 500);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <>
      {/* Toggle Button — always visible */}
      <button
        onClick={onToggle}
        className="fixed top-[50%] left-0 z-50 -translate-y-1/2 bg-blue-600/80 hover:bg-blue-500 text-white px-1.5 py-4 rounded-r-lg backdrop-blur-md transition-all duration-300 shadow-lg shadow-blue-500/20 group"
        style={{ left: isOpen ? "320px" : "0px", transition: "left 0.3s ease" }}
        title={isOpen ? "Close History" : "Open History"}
      >
        <svg
          className={`w-4 h-4 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Sidebar Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 z-40 h-full w-[320px] bg-[#0c0c1a]/95 backdrop-blur-xl border-r border-white/10 flex flex-col shadow-2xl shadow-black/50"
          >
            {/* Header */}
            <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-widest flex items-center gap-2">
                <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                History
              </h2>
              <span className="text-xs text-zinc-500 bg-white/5 px-2 py-0.5 rounded-full">
                {summaries.length} {summaries.length === 1 ? "item" : "items"}
              </span>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {summaries.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-zinc-600 px-6 text-center">
                  <svg className="w-10 h-10 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <p className="text-xs">No summaries yet.</p>
                  <p className="text-xs mt-1 text-zinc-700">Generate one and it will appear here.</p>
                </div>
              ) : (
                <AnimatePresence>
                  {summaries.map((s) => (
                    <motion.div
                      key={s.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                      onClick={() => onSelect(s)}
                      className={`group relative p-3 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.06] hover:border-blue-500/20 cursor-pointer transition-all duration-200 ${
                        deletingId === s.id ? "opacity-50 scale-95" : ""
                      }`}
                    >
                      {/* Title */}
                      <p className="text-xs font-medium text-zinc-300 truncate pr-6">
                        {s.title || "Untitled Summary"}
                      </p>

                      {/* Preview */}
                      <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">
                        {s.summary_text}
                      </p>

                      {/* Metadata Row */}
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-[10px] text-zinc-600">{formatDate(s.created_at)}</span>
                        {s.processing_time_ms && (
                          <span className="text-[10px] text-zinc-600 flex items-center gap-1">
                            <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            {(s.processing_time_ms / 1000).toFixed(1)}s
                          </span>
                        )}
                      </div>

                      {/* Delete Button */}
                      <button
                        onClick={(e) => handleDelete(e, s.id)}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all duration-200 p-1 rounded-md hover:bg-red-500/10"
                        title="Delete"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-white/5 text-center">
              <p className="text-[10px] text-zinc-700">Summaries are saved to your account</p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
