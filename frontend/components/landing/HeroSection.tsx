'use client';

import { motion, Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from "react";

function useTypewriter(text: string, speed: number = 40, delay: number = 0) {
  const [displayedText, setDisplayedText] = useState("");
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timeout);
  }, [delay]);

  useEffect(() => {
    if (!started) return;
    let i = 0;
    const interval = setInterval(() => {
      setDisplayedText(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed, started]);

  return displayedText;
}

interface HeroSectionProps {
  setIsCompressing?: (val: boolean) => void;
}

export default function HeroSection({ setIsCompressing }: HeroSectionProps) {
  const title = useTypewriter("Transform Legislative Chaos into Clarity.", 60, 200);
  const subtitle = useTypewriter("Enterprise-grade AI built specifically for legal analysis. Process thousands of pages in milliseconds.", 30, 1800);

  const container: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.4
      }
    }
  };

  const item: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
  };

  return (
    <section className="landing-section relative w-full min-w-[100vw] min-h-screen h-auto md:h-screen flex flex-col items-center justify-center overflow-hidden px-6 pt-24 md:pt-0 pb-16 md:pb-0">
      {/* Subtle Grid Overlay */}
      <div className="absolute inset-0 z-0 opacity-10 pointer-events-none" 
           style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      
      <motion.div 
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true }}
        className="relative z-10 w-full max-w-4xl text-center pointer-events-none flex flex-col items-center"
      >
        <motion.div variants={item} className="mb-6 md:mb-8 inline-flex items-center gap-2 px-3 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] md:text-xs font-semibold uppercase tracking-wider">
          Enterprise Legal AI · SOC2 Compliant
        </motion.div>

        <motion.h1 variants={item} className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight mb-6 md:mb-8 drop-shadow-2xl pointer-events-auto text-white leading-tight min-h-[140px] md:min-h-[160px] flex items-center justify-center">
          <span>
            {title}
            {title.length < "Transform Legislative Chaos into Clarity.".length && (
              <span className="inline-block w-1 md:w-1.5 h-8 md:h-12 bg-indigo-500 animate-pulse ml-2 align-middle"></span>
            )}
          </span>
        </motion.h1>

        <motion.p variants={item} className="text-sm sm:text-base md:text-2xl text-zinc-400 max-w-2xl mx-auto mb-10 md:mb-12 font-medium leading-relaxed px-4 md:px-0" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          {subtitle}
        </motion.p>

        <motion.div variants={item} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4 pointer-events-auto w-full sm:w-auto px-4 sm:px-0">
          <Link href="/login" passHref className="w-full sm:w-auto">
            <motion.div
              onHoverStart={() => setIsCompressing?.(true)}
              onHoverEnd={() => setIsCompressing?.(false)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="group relative flex items-center justify-center px-6 md:px-8 py-3 md:py-4 text-base md:text-lg font-bold text-white transition-all duration-300 bg-indigo-600 rounded-md overflow-hidden hover:shadow-[0_0_40px_rgba(99,102,241,0.6)] w-full"
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-indigo-500 to-indigo-700 transition-opacity opacity-0 group-hover:opacity-100"></div>
              <span className="relative flex items-center gap-3">
                Log in
                <ArrowRight className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
              </span>
            </motion.div>
          </Link>
          <Link 
            href="/signup"
            className="w-full sm:w-auto px-6 md:px-8 py-3 md:py-4 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-md font-bold flex items-center justify-center gap-2 transition-all text-base md:text-lg"
          >
            Sign up
          </Link>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 1 }}
          className="absolute -bottom-24 md:-bottom-32 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 pointer-events-auto"
        >
          <span className="text-white/40 text-[10px] uppercase tracking-[0.2em] hidden sm:block">scroll to explore</span>
          <div className="w-[1px] h-8 md:h-12 bg-gradient-to-b from-indigo-500 to-transparent hidden sm:block" />
        </motion.div>
      </motion.div>
    </section>
  );
}
