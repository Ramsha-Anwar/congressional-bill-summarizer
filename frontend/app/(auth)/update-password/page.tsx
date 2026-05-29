'use client';

import { updatePassword } from '@/app/auth/actions';
import { IconLoader2, IconLock } from '@tabler/icons-react';
import { useFormStatus } from 'react-dom';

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

export default function UpdatePasswordPage() {
  return (
    <div className="flex flex-col space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white tracking-tight">Set new password</h2>
        <p className="text-sm text-white/60 mt-2">
          Please enter your new password below.
        </p>
      </div>

      <form action={updatePassword} className="space-y-4">
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-white/80">
            New Password
          </label>
          <div className="mt-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <IconLock className="h-5 w-5 text-white/40" />
            </div>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              className="appearance-none block w-full pl-10 pr-3 py-2 border border-white/10 rounded-md shadow-sm bg-white/5 text-white placeholder-white/30 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              placeholder="••••••••"
            />
          </div>
        </div>

        <SubmitButton text="Update password" />
      </form>
    </div>
  );
}
