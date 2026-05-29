'use client';

import { Suspense } from 'react';
import { login, signInWithProvider } from '@/app/auth/actions';
import Link from 'next/link';
import { IconBrandGoogle, IconBrandGithub, IconLoader2, IconMail } from '@tabler/icons-react';
import { useFormStatus } from 'react-dom';
import { useSearchParams } from 'next/navigation';

function SubmitButton({ text }: { text: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      {pending ? <IconLoader2 className="animate-spin w-5 h-5" /> : text}
    </button>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const message = searchParams.get('message');

  return (
    <div className="flex flex-col space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white tracking-tight">Welcome back</h2>
        <p className="text-sm text-white/60 mt-2">
          Do not have an account?{' '}
          <Link href="/signup" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
            Sign up
          </Link>
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-md text-red-400 text-sm text-center">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-md text-emerald-400 text-sm text-center">
          {message}
        </div>
      )}

      <div className="flex flex-col space-y-3">
        <form action={signInWithProvider.bind(null, 'google')}>
          <button
            type="submit"
            className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-white/10 rounded-md shadow-sm bg-white/5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
          >
            <IconBrandGoogle className="w-5 h-5 text-white" />
            Continue with Google
          </button>
        </form>
        <form action={signInWithProvider.bind(null, 'github')}>
          <button
            type="submit"
            className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-white/10 rounded-md shadow-sm bg-white/5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
          >
            <IconBrandGithub className="w-5 h-5" />
            Continue with GitHub
          </button>
        </form>
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/10" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-[#12131C] text-white/40">Or continue with email</span>
        </div>
      </div>

      <form action={login} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-white/80">
            Email address
          </label>
          <div className="mt-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <IconMail className="h-5 w-5 text-white/40" />
            </div>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="appearance-none block w-full pl-10 pr-3 py-2 border border-white/10 rounded-md shadow-sm bg-white/5 text-white placeholder-white/30 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-medium text-white/80">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300 font-medium">
              Forgot password?
            </Link>
          </div>
          <div className="mt-1">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="appearance-none block w-full px-3 py-2 border border-white/10 rounded-md shadow-sm bg-white/5 text-white placeholder-white/30 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
        </div>

        <SubmitButton text="Sign in" />
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
