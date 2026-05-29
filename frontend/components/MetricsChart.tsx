/**
 * MetricsChart.tsx — Animated Quality Metrics Display
 * ====================================================
 *
 * Three cards that appear after a summary is generated:
 * 1. ROUGE-L Score  — circular progress ring (blue gradient)
 * 2. BERTScore      — circular progress ring (purple gradient)
 * 3. Latency        — animated counter (green gradient)
 *
 * Each card fades in with a staggered delay for a polished entrance.
 */

"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface MetricsChartProps {
  rouge_l: number; // 0 to 1
  bertscore: number; // 0 to 1
  latency_ms: number;
}

// ---------------------------------------------------------------------------
// Circular Progress Ring (SVG)
// ---------------------------------------------------------------------------
function CircularRing({
  value,
  gradientId,
  colorFrom,
  colorTo,
}: {
  value: number; // 0 to 1
  gradientId: string;
  colorFrom: string;
  colorTo: string;
}) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - animatedValue * circumference;

  // Animate from 0 to target value
  useEffect(() => {
    const timer = setTimeout(() => setAnimatedValue(value), 100);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <div className="relative w-28 h-28 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        {/* Gradient definition */}
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colorFrom} />
            <stop offset="100%" stopColor={colorTo} />
          </linearGradient>
        </defs>

        {/* Background ring (dark track) */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="6"
        />

        {/* Animated progress ring */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: "stroke-dashoffset 1.5s ease-out" }}
        />
      </svg>

      {/* Center text — the percentage */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xl font-bold text-white">
          {(animatedValue * 100).toFixed(1)}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Animated Counter (for latency)
// ---------------------------------------------------------------------------
function AnimatedCounter({ target }: { target: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const duration = 1200; // ms
    const steps = 60;
    const increment = target / steps;
    let current = 0;

    const interval = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(interval);
      } else {
        setCount(Math.round(current));
      }
    }, duration / steps);

    return () => clearInterval(interval);
  }, [target]);

  return (
    <span className="text-3xl font-bold text-white">{count}</span>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
export default function MetricsChart({
  rouge_l,
  bertscore,
  latency_ms,
}: MetricsChartProps) {
  // Staggered card animation config
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.15, duration: 0.5, ease: "easeOut" as const },
    }),
  };

  const cards = [
    {
      title: "ROUGE-L",
      description: "Measures overlap with reference summary",
      type: "ring" as const,
      value: rouge_l,
      gradientId: "rouge-gradient",
      colorFrom: "#3b82f6",
      colorTo: "#06b6d4",
    },
    {
      title: "BERTScore",
      description: "Semantic similarity using BERT embeddings",
      type: "ring" as const,
      value: bertscore,
      gradientId: "bert-gradient",
      colorFrom: "#8b5cf6",
      colorTo: "#ec4899",
    },
    {
      title: "Latency",
      description: "Time to generate summary",
      type: "counter" as const,
      value: latency_ms,
      gradientId: "",
      colorFrom: "#22c55e",
      colorTo: "#10b981",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-4 w-full max-w-[680px] mx-auto mt-6">
      {cards.map((card, i) => (
        <motion.div
          key={card.title}
          custom={i}
          initial="hidden"
          animate="visible"
          variants={cardVariants}
          className="rounded-2xl p-5 border border-white/10 text-center"
          style={{
            background: "rgba(255, 255, 255, 0.03)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
        >
          {card.type === "ring" ? (
            <CircularRing
              value={card.value}
              gradientId={card.gradientId}
              colorFrom={card.colorFrom}
              colorTo={card.colorTo}
            />
          ) : (
            <div className="w-28 h-28 mx-auto flex flex-col items-center justify-center">
              <AnimatedCounter target={card.value} />
              <span className="text-xs text-zinc-400 mt-1">ms</span>
            </div>
          )}

          <h3
            className="text-sm font-semibold text-white mt-3"
            style={{
              background: `linear-gradient(135deg, ${card.colorFrom}, ${card.colorTo})`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {card.title}
          </h3>
          <p className="text-xs text-zinc-500 mt-1 leading-tight">
            {card.description}
          </p>
        </motion.div>
      ))}
    </div>
  );
}
