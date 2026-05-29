'use client';

import { useState, useMemo, useEffect } from 'react';
import Scene3D from '@/components/landing/Scene3D';
import HorizontalScroll from '@/components/landing/HorizontalScroll';
import Navbar from '@/components/landing/Navbar';
import ProgressBar from '@/components/landing/ProgressBar';
import SectionDots from '@/components/landing/SectionDots';

// Sections
import HeroSection from '@/components/landing/HeroSection';
import ProblemSection from '@/components/landing/ProblemSection';
import SolutionSection from '@/components/landing/SolutionSection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
import MetricsSection from '@/components/landing/MetricsSection';

import CTASection from '@/components/landing/CTASection';

export default function MergedLandingPage() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Determine active section index (0-5)
  const activeSection = useMemo(() => {
    return Math.min(5, Math.floor(scrollProgress * 6));
  }, [scrollProgress]);

  // Handle mobile detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Handle navbar clicks to scroll to specific sections
  const handleNavClick = (index: number) => {
    if (isMobile) {
      window.scrollTo({
        top: index * window.innerHeight,
        behavior: 'smooth'
      });
    } else {
      const N = 6; // Number of sections
      const p = index / (N - 1);
      const totalScroll = N * window.innerWidth;
      
      window.scrollTo({
        top: p * totalScroll,
        behavior: 'smooth'
      });
    }
  };

  if (isMobile) {
    return (
      <main className="bg-[#080810] text-white">
        <div className="fixed top-0 left-0 w-full bg-indigo-600 text-white text-[10px] font-bold py-2 text-center z-[100] uppercase tracking-widest">
          For the full experience, view on desktop
        </div>
        <Navbar activeSection={activeSection} onNavClick={handleNavClick} />
        <div className="flex flex-col pt-20">
          <HeroSection setIsCompressing={setIsCompressing} />
          <ProblemSection />
          <SolutionSection />
          <HowItWorksSection />
          <MetricsSection />
          <CTASection />
        </div>
      </main>
    );
  }

  return (
    <main className="relative bg-[#080810] overflow-hidden">
      {/* 3D Background */}
      <Scene3D scrollProgress={scrollProgress} isCompressing={isCompressing} />

      {/* Navigation & UI */}
      <Navbar activeSection={activeSection} onNavClick={handleNavClick} />
      <SectionDots activeSection={activeSection} />
      <ProgressBar progress={scrollProgress} />

      {/* Horizontal Scroll Experience */}
      <HorizontalScroll setScrollProgress={setScrollProgress}>
        <HeroSection setIsCompressing={setIsCompressing} />
        <ProblemSection />
        <SolutionSection />
        <HowItWorksSection />
        <MetricsSection />
        <CTASection />
      </HorizontalScroll>
    </main>
  );
}
