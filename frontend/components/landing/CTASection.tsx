'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import LexisLogo from './LexisLogo';

export default function CTASection() {
  return (
    <section className="landing-section w-full min-w-[100vw] min-h-screen h-auto md:h-screen flex flex-col bg-[#080810] px-6 md:px-12 lg:px-24 pt-12 md:pt-0">
      
      {/* Main CTA Area */}
      <div className="flex-1 flex flex-col items-center justify-center text-center py-16 md:py-0">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-4xl md:text-5xl lg:text-7xl font-bold text-white mb-6 md:mb-8 leading-tight"
        >
          Start using Lexis today.
        </motion.h2>
        
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-white/40 text-base md:text-lg mb-10 md:mb-12 max-w-lg mx-auto"
        >
          Free forever for basic use. No credit card required. Join hundreds of researchers and citizens making sense of our government.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-col items-center"
        >
          <Link
            href="/signup"
            className="group px-8 md:px-10 py-4 md:py-5 bg-gradient-to-r from-indigo-500 to-indigo-700 hover:from-indigo-600 hover:to-indigo-800 text-white rounded-md font-bold text-lg md:text-xl flex items-center gap-3 transition-all transform hover:scale-105 shadow-2xl shadow-indigo-500/20"
          >
            Create Free Account
            <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
          </Link>
          <Link
            href="/login"
            className="mt-6 md:mt-4 text-sm text-white/40 hover:text-white transition-colors"
          >
            Already have an account? <span className="text-indigo-400 font-semibold">Log in</span>
          </Link>
        </motion.div>

        <div className="mt-12 md:mt-16 flex flex-wrap justify-center gap-4 md:gap-8 text-white/30 text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] px-4">
          <span className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            Enterprise API Available
          </span>
          <span className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            SOC2 Type II Certified
          </span>
          <span className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            Dedicated Support
          </span>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 md:py-12 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8 text-center md:text-left">
        <div className="flex items-center gap-2 font-bold text-lg text-white">
          <LexisLogo className="w-5 h-5 text-indigo-500" />
          <span>Lexis</span>
        </div>

        <div className="flex flex-wrap justify-center md:justify-end gap-6 md:gap-8 text-xs md:text-sm font-medium text-white/40">
          <a href="#" className="hover:text-white transition-colors">Enterprise SLA</a>
          <a href="#" className="hover:text-white transition-colors">Security</a>
          <a href="#" className="hover:text-white transition-colors">API Docs</a>
          <a href="#" className="hover:text-white transition-colors">Contact</a>
        </div>

        <div className="text-[10px] md:text-sm font-medium text-white/20">
          © 2026 Lexis · Built by Ramsha Anwar
        </div>
      </footer>

    </section>
  );
}
