'use client';

interface SectionDotsProps {
  activeSection: number;
}

const dots = Array.from({ length: 7 });

export default function SectionDots({ activeSection }: SectionDotsProps) {
  return (
    <div className="fixed right-8 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-4">
      {dots.map((_, i) => (
        <div
          key={i}
          className={`
            w-2 h-2 rounded-full transition-all duration-300
            ${activeSection === i 
              ? 'bg-indigo-500 scale-150 shadow-[0_0_10px_rgba(99,102,241,0.5)]' 
              : 'bg-white/30 hover:bg-white/50'}
          `}
        />
      ))}
    </div>
  );
}
