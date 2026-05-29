'use client';

import { Suspense } from 'react';
import { forgotPassword } from '@/app/auth/actions';
import Link from 'next/link';
import { IconLoader2, IconMail, IconArrowLeft } from '@tabler/icons-react';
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

function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const message = searchParams.get('message');

  return (
    <div className="flex flex-col space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white tracking-tight">Reset your password</h2>
        <p className="text-sm text-white/60 mt-2">
          Enter your email and we will send you a link to reset your password.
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

      <form action={forgotPassword} className="space-y-4">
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

        <SubmitButton text="Send reset link" />
      </form>

      <div className="text-center mt-4">
        <Link href="/login" className="inline-flex items-center gap-1 text-sm text-white/60 hover:text-white transition-colors">
          <IconArrowLeft className="w-4 h-4" />
          Back to login
        </Link>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
