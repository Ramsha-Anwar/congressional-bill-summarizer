'use client';

import { motion, useInView } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';
import { IconClock, IconFiles, IconBrain } from '@tabler/icons-react';

const Counter = ({ target, duration = 2 }: { target: number; duration?: number }) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (inView) {
      const end = target;
      const totalFrames = duration * 60;
      let frame = 0;

      const timer = setInterval(() => {
        frame++;
        const progress = frame / totalFrames;
        const currentCount = Math.floor(end * progress);
        
        if (frame >= totalFrames) {
          setCount(end);
          clearInterval(timer);
        } else {
          setCount(currentCount);
        }
      }, 1000 / 60);

      return () => clearInterval(timer);
    }
  }, [inView, target, duration]);

  return <span ref={ref}>{count.toLocaleString()}</span>;
};

export default function ProblemSection() {
  return (
    <section className="landing-section w-full min-w-[100vw] min-h-screen h-auto md:h-screen flex items-center justify-center bg-transparent px-6 md:px-12 lg:px-24 py-12 md:py-0">
      <div className="max-w-7xl w-full grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center">
        
        {/* Left Content */}
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ margin: "-100px" }}
        >
          <span className="text-indigo-500 font-bold tracking-[0.2em] text-xs md:text-sm mb-4 block uppercase text-center md:text-left">The Problem</span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 md:mb-8 leading-tight text-center md:text-left">
            Legislative tracking<br />is broken.
          </h2>
          <p className="text-white/60 text-base md:text-lg mb-10 md:mb-12 leading-relaxed max-w-lg mx-auto md:mx-0 text-center md:text-left">
            The average Congressional bill is thousands of pages long. Regulatory blind spots and manual review processes are costing enterprises millions in missed compliance mandates.
          </p>

          <div className="space-y-4 md:space-y-6">
            {[
              { icon: IconClock, text: "Thousands of billable hours wasted on manual review" },
              { icon: IconFiles, text: "Regulatory blind spots cost companies millions" },
              { icon: IconBrain, text: "Critical compliance mandates buried on page 147" }
            ].map((item, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 * i }}
                className="flex items-center gap-4 text-white/80"
              >
                <div className="shrink-0 w-10 h-10 rounded-md bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                  <item.icon size={20} />
                </div>
                <span className="font-medium text-sm md:text-base">{item.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Right Visual */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="relative flex flex-col items-center justify-center p-8 md:p-12 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm mt-8 md:mt-0"
        >
          <div className="text-center mb-8 md:mb-12">
            <div className="text-5xl md:text-7xl font-black text-white mb-2">
              <Counter target={17000} />
            </div>
            <div className="text-white/40 uppercase tracking-widest text-xs md:text-sm font-bold">Average Words Per Bill</div>
          </div>

          <div className="w-full max-w-xs space-y-4">
            <div className="flex justify-between text-xs md:text-sm font-bold uppercase tracking-tighter">
              <span className="text-white/40">Manual Review Completion</span>
              <span className="text-indigo-400">12%</span>
            </div>
            <div className="h-4 w-full bg-white/10 rounded-md overflow-hidden p-1">
              <motion.div 
                initial={{ width: 0 }}
                whileInView={{ width: '12%' }}
                transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
                className="h-full bg-indigo-500 rounded-sm shadow-[0_0_20px_rgba(99,102,241,0.5)]"
              />
            </div>
            <p className="text-center text-[10px] md:text-xs text-white/30 italic mt-4">
              * Based on enterprise compliance risk analysis
            </p>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
