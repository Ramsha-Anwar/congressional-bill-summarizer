'use client';

import { Suspense } from 'react';
import { signup, signInWithProvider } from '@/app/auth/actions';
import Link from 'next/link';
import { IconBrandGoogle, IconBrandGithub, IconLoader2, IconMail, IconUser } from '@tabler/icons-react';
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

function SignupForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const message = searchParams.get('message');

  return (
    <div className="flex flex-col space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white tracking-tight">Create an account</h2>
        <p className="text-sm text-white/60 mt-2">
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
            Sign in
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
          <span className="px-2 bg-[#12131C] text-white/40">Or sign up with email</span>
        </div>
      </div>

      <form action={signup} className="space-y-4">
        <div>
          <label htmlFor="full_name" className="block text-sm font-medium text-white/80">
            Full name
          </label>
          <div className="mt-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <IconUser className="h-5 w-5 text-white/40" />
            </div>
            <input
              id="full_name"
              name="full_name"
              type="text"
              autoComplete="name"
              required
              className="appearance-none block w-full pl-10 pr-3 py-2 border border-white/10 rounded-md shadow-sm bg-white/5 text-white placeholder-white/30 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              placeholder="Jane Doe"
            />
          </div>
        </div>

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
          <label htmlFor="password" className="block text-sm font-medium text-white/80">
            Password
          </label>
          <div className="mt-1">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              className="appearance-none block w-full px-3 py-2 border border-white/10 rounded-md shadow-sm bg-white/5 text-white placeholder-white/30 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
        </div>

        <SubmitButton text="Sign up" />
      </form>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
