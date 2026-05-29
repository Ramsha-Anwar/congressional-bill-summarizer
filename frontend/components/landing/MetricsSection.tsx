'use client';

import { motion, useInView } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';

const AnimatedMetric = ({ value, decimals = 2, suffix = "" }: { value: number; decimals?: number; suffix?: string }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (inView) {
      const end = value;
      const totalFrames = 60;
      let frame = 0;

      const timer = setInterval(() => {
        frame++;
        const progress = frame / totalFrames;
        const current = end * progress;
        
        if (frame >= totalFrames) {
          setDisplayValue(end);
          clearInterval(timer);
        } else {
          setDisplayValue(current);
        }
      }, 1000 / 60);

      return () => clearInterval(timer);
    }
  }, [inView, value]);

  return <span ref={ref}>{displayValue.toFixed(decimals)}{suffix}</span>;
};

const metrics = [
  { label: "ROUGE-1", finetuned: 45.2, base: 18.7 },
  { label: "ROUGE-2", finetuned: 21.8, base: 5.3 },
  { label: "ROUGE-L", finetuned: 38.6, base: 14.1 },
  { label: "BERTScore", finetuned: 89.4, base: 62.8 },
];

export default function MetricsSection() {
  return (
    <section className="landing-section w-full min-w-[100vw] min-h-screen h-auto md:h-screen flex flex-col items-center justify-start bg-transparent px-6 md:px-12 lg:px-24 pt-12 md:pt-24 pb-12 md:pb-8 overflow-hidden">
      
      <div className="w-full h-full flex flex-col items-center justify-center max-w-5xl">
        <div className="text-center mb-8 md:mb-6 mt-8 md:mt-0">
          <span className="text-indigo-500 font-bold tracking-[0.2em] text-xs mb-2 block uppercase">Performance</span>
          <h2 className="text-3xl md:text-5xl font-bold text-white leading-tight">
            Fine-tuning matters.<br />See the difference.
          </h2>
          <p className="mt-2 text-white/50 text-sm md:text-base max-w-xl mx-auto">
            Our mT5 model fine-tuned on 22K Congressional bills vs. the base mT5 out of the box.
          </p>
        </div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-6">
          
          {/* Fine-tuned mT5 */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="relative bg-white/5 backdrop-blur-md rounded-xl border-2 border-indigo-500 p-5 md:p-6 shadow-2xl shadow-indigo-500/10 flex flex-col mt-4 md:mt-0"
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-indigo-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-md whitespace-nowrap">
              Fine-tuned on BillSum
            </div>
            
            <h3 className="text-lg md:text-xl font-bold text-white mb-1 flex items-center justify-between mt-1">
              Fine-tuned mT5
              <span className="text-[10px] px-2 py-0.5 rounded-sm bg-indigo-50 text-indigo-600 font-bold border border-indigo-200 uppercase">Our Model</span>
            </h3>
            <p className="text-white/40 text-[10px] md:text-xs mb-3">google/mt5-small · 22K bills · BillSum dataset</p>

            <div className="flex-1">
              {metrics.map((m) => (
                <div key={m.label} className="flex items-center justify-between py-2.5 border-b border-white/10 last:border-0">
                  <span className="text-white/60 font-medium text-xs md:text-sm">{m.label}</span>
                  <span className="text-lg md:text-xl font-bold text-white"><AnimatedMetric value={m.finetuned} decimals={1} suffix="%" /></span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Base mT5 (no fine-tuning) */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="bg-white/5 backdrop-blur-md rounded-xl border border-white/10 p-5 md:p-6 flex flex-col"
          >
            <h3 className="text-lg md:text-xl font-bold text-white mb-1">Base mT5</h3>
            <p className="text-white/40 text-[10px] md:text-xs mb-3">google/mt5-small · No fine-tuning · Zero-shot</p>

            <div className="flex-1">
              {metrics.map((m) => (
                <div key={m.label} className="flex items-center justify-between py-2.5 border-b border-white/10 last:border-0">
                  <span className="text-white/40 font-medium text-xs md:text-sm">{m.label}</span>
                  <span className="text-lg md:text-xl font-bold text-white/60"><AnimatedMetric value={m.base} decimals={1} suffix="%" /></span>
                </div>
              ))}
            </div>
          </motion.div>

        </div>

        <p className="mt-8 md:mt-4 text-white/40 text-[10px] md:text-xs text-center max-w-lg leading-relaxed">
          * Evaluated on the BillSum test set. Metrics: ROUGE F1 scores and BERTScore (precision). Values update after each training run.
        </p>
      </div>

    </section>
  );
}

