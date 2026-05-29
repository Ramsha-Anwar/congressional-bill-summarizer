'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Safe isomorphic layout effect for Next.js SSR to avoid server console warning logs
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface HorizontalScrollProps {
  children: React.ReactNode;
  setScrollProgress: (progress: number) => void;
}

export default function HorizontalScroll({ children, setScrollProgress }: HorizontalScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(wrapperRef.current, {
        x: () => -(wrapperRef.current!.scrollWidth - window.innerWidth),
        ease: "none",
        scrollTrigger: {
          trigger: containerRef.current,
          pin: true,
          scrub: 1,
          end: () => `+=${wrapperRef.current!.scrollWidth}`,
          onUpdate: (self) => {
            setScrollProgress(self.progress);
          },
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [setScrollProgress]);

  return (
    <div ref={containerRef} className="relative overflow-hidden">
      <div 
        ref={wrapperRef} 
        className="flex flex-row will-change-transform"
        style={{ width: `${React.Children.count(children) * 100}vw` }}
      >
        {children}
      </div>
    </div>
  );
}
