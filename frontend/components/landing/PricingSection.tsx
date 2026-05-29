'use client';

import { motion } from 'framer-motion';
import { IconCheck } from '@tabler/icons-react';
import Link from 'next/link';

const tiers = [
  {
    name: "Starter",
    price: "$49",
    description: "Perfect for boutique law firms and independent researchers.",
    features: ["100 summaries / month", "Standard risk detection", "Email support"],
    cta: "Start free trial",
    highlight: false
  },
  {
    name: "Professional",
    price: "$199",
    description: "For organizations that need unlimited processing power.",
    features: ["Unlimited processing", "Advanced compliance mapping", "API access", "Priority support"],
    cta: "Get Professional",
    highlight: true
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "Customized solutions for large organizations and governments.",
    features: ["Unlimited + SLA", "Custom data integration", "Dedicated success manager", "SOC2 Compliance"],
    cta: "Contact Sales",
    highlight: false
  }
];

export default function PricingSection() {
  return (
    <section className="landing-section min-w-[100vw] h-screen flex flex-col items-center justify-center bg-transparent px-12 md:px-24">
      
      <div className="text-center mb-16">
        <h2 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
          Simple pricing.<br />No surprises.
        </h2>
        <p className="text-white/60 text-lg max-w-lg mx-auto">
          Start free. Scale when you need to. Choose the plan that fits your research speed.
        </p>
      </div>

      <div className="max-w-6xl w-full grid md:grid-cols-3 gap-8 items-end">
        {tiers.map((tier, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.8 }}
            className={`
              relative bg-white/5 backdrop-blur-md rounded-xl p-10 border transition-all duration-500 hover:-translate-y-2
              ${tier.highlight ? 'border-indigo-500 shadow-2xl shadow-indigo-500/10 scale(1.03)' : 'border-white/10 shadow-xl shadow-black/50'}
            `}
          >
            {tier.highlight && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-indigo-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-md">
                Recommended
              </div>
            )}
            
            <div className="mb-8">
              <h3 className="text-xl font-bold text-white mb-2">{tier.name}</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-white">{tier.price}</span>
                {tier.price !== "Custom" && <span className="text-white/40 font-medium">/month</span>}
              </div>
              <p className="mt-4 text-white/60 text-sm leading-relaxed">
                {tier.description}
              </p>
            </div>

            <div className="space-y-4 mb-10">
              {tier.features.map((feature, j) => (
                <div key={j} className="flex items-center gap-3 text-sm font-medium text-white/80">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center ${tier.highlight ? 'bg-indigo-500 text-white' : 'bg-white/10 text-white/40'}`}>
                    <IconCheck size={12} />
                  </div>
                  {feature}
                </div>
              ))}
            </div>

            <Link
              href="/dashboard"
              className={`
                w-full py-4 rounded-md font-bold text-center transition-all
                ${tier.highlight 
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/20' 
                  : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'}
              `}
            >
              {tier.cta}
            </Link>
          </motion.div>
        ))}
      </div>

    </section>
  );
}
