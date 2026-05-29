import Link from 'next/link';
import LexisLogo from '@/components/landing/LexisLogo';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#080810] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-500/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10">
        <Link href="/" className="flex items-center justify-center gap-2 mb-8 group">
          <LexisLogo className="w-8 h-8 text-indigo-500 group-hover:scale-110 transition-transform" />
          <span className="text-2xl font-bold text-white tracking-tight">Lexis</span>
        </Link>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="bg-white/5 backdrop-blur-xl py-8 px-4 shadow-2xl shadow-indigo-500/10 border border-white/10 sm:rounded-xl sm:px-10">
          {children}
        </div>
      </div>
    </div>
  );
}
