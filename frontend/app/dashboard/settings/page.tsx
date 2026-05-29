'use client';

import { deleteAccount, updatePassword } from '@/app/auth/actions';
import { IconLoader2, IconLock, IconTrash, IconArrowLeft } from '@tabler/icons-react';
import Link from 'next/link';
import { useFormStatus } from 'react-dom';

function SubmitButton({ text, variant = 'primary' }: { text: string, variant?: 'primary' | 'danger' }) {
  const { pending } = useFormStatus();
  
  const baseClass = "w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors";
  const colorClass = variant === 'danger' 
    ? "bg-red-600 hover:bg-red-700 focus:ring-red-500" 
    : "bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500";

  return (
    <button type="submit" disabled={pending} className={`${baseClass} ${colorClass}`}>
      {pending ? <IconLoader2 className="animate-spin w-5 h-5" /> : text}
    </button>
  );
}

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-[#080810] text-white flex flex-col font-sans p-8">
      <div className="max-w-2xl w-full mx-auto">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors mb-8">
          <IconArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        
        <h1 className="text-3xl font-bold mb-8">Account Settings</h1>

        <div className="space-y-8">
          {/* Change Password Section */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-md">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <IconLock className="w-5 h-5 text-indigo-400" />
              Change Password
            </h2>
            <p className="text-sm text-zinc-400 mb-6">Update your account password. You will be signed out on all other devices.</p>
            
            <form action={updatePassword} className="space-y-4 max-w-sm">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-white/80 mb-1">
                  New Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  className="appearance-none block w-full px-3 py-2 border border-white/10 rounded-md shadow-sm bg-white/5 text-white placeholder-white/30 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="••••••••"
                />
              </div>
              <SubmitButton text="Update Password" />
            </form>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6 backdrop-blur-md">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-red-400">
              <IconTrash className="w-5 h-5" />
              Danger Zone
            </h2>
            <p className="text-sm text-zinc-400 mb-6">
              Permanently delete your account and all of your generated summaries. This action cannot be undone.
            </p>
            
            <form action={deleteAccount} className="max-w-sm">
              <SubmitButton text="Delete Account" variant="danger" />
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
