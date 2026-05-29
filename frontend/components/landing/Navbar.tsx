'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import LexisLogo from './LexisLogo';

interface NavbarProps {
  activeSection: number;
  onNavClick: (index: number) => void;
}

const sections = ['Hero', 'Problem', 'Solution', 'How it Works', 'Results'];

export default function Navbar({ activeSection, onNavClick }: NavbarProps) {

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 h-20 flex items-center justify-between px-8 transition-colors duration-500",
        "bg-[#080810]/60 text-white border-b border-white/10 backdrop-blur-xl"
      )}
    >
      <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-white">
        <LexisLogo className="w-6 h-6 text-indigo-500" />
        <span>Lexis</span>
      </div>

      <div className="hidden md:flex items-center gap-8">
        {sections.map((name, i) => (
          <button
            key={name}
            onClick={() => onNavClick(i)}
            className={cn(
              "text-sm font-medium transition-colors",
              activeSection === i 
                ? "text-indigo-500" 
                : "text-white/60 hover:text-white"
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/login"
          className="px-5 py-2 text-white/70 hover:text-white text-sm font-semibold transition-colors"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-semibold transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-indigo-500/20"
        >
          Sign up
        </Link>
      </div>
    </motion.nav>
  );
}
