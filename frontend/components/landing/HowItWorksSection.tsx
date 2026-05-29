'use client';

import { motion } from 'framer-motion';
import { IconClipboardText, IconCpu, IconSparkles } from '@tabler/icons-react';

const steps = [
  {
    icon: IconClipboardText,
    title: "Connect your data source",
    body: "Upload complex legislation (PDF, DOCX) or integrate directly with our enterprise API."
  },
  {
    icon: IconCpu,
    title: "mT5 Transformer Analysis",
    body: "Our fine-tuned mT5 model extracts key provisions, identifies compliance risks, and generates concise summaries from complex legislation."
  },
  {
    icon: IconSparkles,
    title: "Actionable Intelligence",
    body: "Receive executive-ready summaries and compliance alerts delivered directly to your dashboard."
  }
];

export default function HowItWorksSection() {
  return (
    <section className="landing-section w-full min-w-[100vw] min-h-screen h-auto md:h-screen flex flex-col items-center justify-center bg-transparent px-6 md:px-12 lg:px-24 py-12 md:py-0">
      
      <div className="text-center mb-12 md:mb-20">
        <span className="text-indigo-500 font-bold tracking-[0.2em] text-xs md:text-sm mb-4 block uppercase">Workflow</span>
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
          Three steps to clarity.
        </h2>
      </div>

      <div className="max-w-6xl w-full grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 relative">
        {/* Connector Line (Desktop only) */}
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-indigo-500/20 border-t border-dashed border-indigo-500/30 -translate-y-1/2 hidden md:block z-0" />

        {steps.map((step, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.2, duration: 0.8 }}
            className="group relative z-10 bg-white/5 backdrop-blur-md p-6 md:p-10 rounded-xl border border-white/10 shadow-xl shadow-black/50 hover:-translate-y-2 transition-all duration-500"
          >
            <div className="w-12 h-12 md:w-16 md:h-16 rounded-md bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-6 md:mb-8 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-500">
              <step.icon size={24} className="md:w-[32px] md:h-[32px]" />
            </div>
            
            <h3 className="text-xl md:text-2xl font-bold text-white mb-3 md:mb-4">{step.title}</h3>
            <p className="text-white/60 leading-relaxed text-sm md:text-base">
              {step.body}
            </p>

            <div className="absolute top-6 right-6 md:top-8 md:right-8 text-3xl md:text-4xl font-black text-indigo-500/5">
              0{i + 1}
            </div>
          </motion.div>
        ))}
      </div>

    </section>
  );
}
