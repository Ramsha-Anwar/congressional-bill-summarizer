'use client';

import { motion } from 'framer-motion';
import { IconSparkles, IconCheck } from '@tabler/icons-react';

export default function SolutionSection() {
  return (
    <section className="landing-section w-full min-w-[100vw] min-h-screen h-auto md:h-screen flex flex-col md:flex-row overflow-hidden py-12 md:py-0">
      <div className="flex-1 bg-transparent flex items-center justify-center md:justify-end px-6 md:px-12 lg:px-24 pb-12 md:pb-0">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-md text-center md:text-right"
        >
          <span className="text-indigo-500 font-bold tracking-[0.2em] text-xs md:text-sm mb-4 block uppercase">
            The Solution
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 md:mb-8 leading-tight">
            Automated
            <br />
            legislative intelligence.
          </h2>
          <p className="text-white/60 text-base md:text-lg mb-8 md:mb-10 leading-relaxed">
            Our fine-tuned mT5 transformer, trained on 22,000+ Congressional bills,
            processes complex legislative documents and extracts key provisions,
            compliance requirements, and structured summaries with measurable accuracy.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs md:text-sm font-bold">
            mT5 Transformer / Fine-tuned on BillSum
          </div>
        </motion.div>
      </div>

      <div className="flex-1 bg-transparent flex items-center justify-center md:justify-start px-6 md:px-12 lg:px-24 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-full opacity-5 pointer-events-none hidden md:block">
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path
              d="M0 100 C 20 0 50 0 100 100"
              stroke="indigo"
              fill="transparent"
              strokeWidth="0.1"
            />
          </svg>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 30, y: 20 }}
          whileInView={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="w-full max-w-xl bg-white/5 backdrop-blur-md rounded-xl shadow-2xl shadow-indigo-500/10 border border-white/10 overflow-hidden relative z-10"
        >
          <div className="px-4 md:px-6 py-3 md:py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-red-400/20" />
              <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-amber-400/20" />
              <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-emerald-400/20" />
            </div>
            <div className="text-[8px] md:text-[10px] font-bold text-white/40 uppercase tracking-widest">
              Live Analysis Mockup
            </div>
          </div>

          <div className="p-5 md:p-8 space-y-5 md:space-y-6">
            <div className="space-y-2 md:space-y-3">
              <label className="text-[10px] md:text-xs font-bold text-white/40 uppercase tracking-tighter">
                Input Text (H.R. 4502)
              </label>
              <div className="p-3 md:p-4 bg-white/5 rounded-md border border-white/10 text-xs md:text-sm text-white/70 font-mono leading-relaxed h-24 md:h-32 overflow-hidden">
                To make appropriations for the Departments of Labor, Health and Human
                Services, and Education, and related agencies for the fiscal year ending
                September 30, 2024, and for other purposes. Be it enacted by the Senate
                and House of Representatives of the United States of America in Congress
                assembled...
              </div>
            </div>

            <div className="w-full h-10 md:h-12 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-md flex items-center justify-center text-white font-bold text-sm md:text-base gap-2 shadow-lg shadow-indigo-500/20">
              <IconSparkles size={16} className="md:w-[18px] md:h-[18px]" />
              Summarize Bill
            </div>

            <div className="space-y-2 md:space-y-3 pt-1 md:pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                <label className="text-[10px] md:text-xs font-bold text-white/40 uppercase tracking-tighter">
                  AI Summary
                </label>
                <div className="flex gap-1.5 md:gap-2">
                  <span className="text-[8px] md:text-[10px] px-1.5 md:px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                    Confidence: 98%
                  </span>
                  <span className="text-[8px] md:text-[10px] px-1.5 md:px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20">
                    Processing: 210ms
                  </span>
                </div>
              </div>
              <div className="p-4 md:p-5 bg-indigo-500/10 rounded-md border border-indigo-500/20 text-white leading-relaxed text-xs md:text-base relative">
                <IconCheck
                  className="absolute top-3 right-3 md:top-4 md:right-4 text-indigo-500 md:w-5 md:h-5"
                  size={16}
                />
                This bill allocates $210 billion for Labor, Health, and Education
                departments for FY2024. Key compliance impact: introduces $15 billion
                for mandatory mental health program reporting starting Q1 2024.
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
