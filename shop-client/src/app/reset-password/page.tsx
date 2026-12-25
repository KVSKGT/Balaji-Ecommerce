'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const router = useRouter()

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const supabase = createClient()
      const { error: updateErr } = await supabase.auth.updateUser({ password })
      if (updateErr) {
        setError(updateErr.message)
        return
      }
      setDone(true)
      window.setTimeout(() => router.push('/products'), 1500)
    } catch {
      setError('Could not update password. Please request a fresh reset link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col w-full max-w-md justify-center mx-auto mt-6 sm:mt-16">
      <form onSubmit={handleReset} className="flex flex-col w-full gap-4 text-slate-50 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-xl">
        <h1 className="text-2xl sm:text-3xl font-bold mb-1">Reset Password</h1>
        <p className="text-sm text-slate-400 mb-2">
          Choose a new password for your Balaji account.
        </p>

        <label className="text-sm" htmlFor="new_password">
          New Password
        </label>
        <input
          id="new_password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="rounded-md px-4 py-2 bg-slate-900 border border-slate-700 focus:border-indigo-500 outline-none transition-colors"
        />

        <label className="text-sm" htmlFor="confirm_password">
          Confirm Password
        </label>
        <input
          id="confirm_password"
          type="password"
          required
          minLength={6}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="••••••••"
          className="rounded-md px-4 py-2 bg-slate-900 border border-slate-700 focus:border-indigo-500 outline-none transition-colors"
        />

        <button
          type="submit"
          disabled={loading || done}
          className="mt-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md px-4 py-2.5 transition-colors font-medium disabled:opacity-50"
        >
          {loading ? 'Updating...' : done ? 'Password Updated!' : 'Update Password'}
        </button>

        {error && (
          <p className="p-3 bg-red-900/40 border border-red-500/40 text-red-200 text-sm rounded-md">
            {error}
          </p>
        )}
        {done && (
          <p className="p-3 bg-emerald-900/40 border border-emerald-500/40 text-emerald-200 text-sm rounded-md">
            Password updated! Redirecting you to the collection...
          </p>
        )}

        <p className="text-center text-sm text-slate-400 mt-2">
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Back to Sign In
          </Link>
        </p>
      </form>
    </div>
  )
}
