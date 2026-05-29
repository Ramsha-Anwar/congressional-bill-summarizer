'use client';

interface ProgressBarProps {
  progress: number;
}

export default function ProgressBar({ progress }: ProgressBarProps) {
  return (
    <div className="fixed bottom-0 left-0 w-full h-1 bg-white/5 z-[60]">
      <div 
        className="h-full bg-indigo-500 transition-all duration-100 ease-out shadow-[0_0_10px_rgba(99,102,241,0.5)]"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
