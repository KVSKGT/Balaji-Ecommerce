'use client'

import Link from 'next/link'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      const supabase = createClient()
      const redirectTo = `${window.location.origin}/reset-password`
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      })
      if (resetError) {
        setError(resetError.message)
      } else {
        setMessage(
          'If an account exists for this email, a password reset link has been sent. Please check your inbox.'
        )
      }
    } catch {
      setError('Could not send password reset email. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col w-full max-w-md justify-center mx-auto mt-6 sm:mt-16">
      <form onSubmit={handleSubmit} className="flex flex-col w-full gap-4 text-slate-50 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-xl">
        <h1 className="text-2xl sm:text-3xl font-bold mb-1">Forgot Password</h1>
        <p className="text-sm text-slate-400 mb-2">
          Enter your registered email and we&apos;ll send you a link to reset your password.
        </p>

        <label className="text-sm" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="rounded-md px-4 py-2 bg-slate-900 border border-slate-700 focus:border-indigo-500 outline-none transition-colors"
        />

        <button
          type="submit"
          disabled={loading}
          className="mt-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md px-4 py-2.5 transition-colors font-medium disabled:opacity-50"
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        {error && (
          <p className="p-3 bg-red-900/40 border border-red-500/40 text-red-200 text-sm rounded-md">
            {error}
          </p>
        )}
        {message && (
          <p className="p-3 bg-emerald-900/40 border border-emerald-500/40 text-emerald-200 text-sm rounded-md">
            {message}
          </p>
        )}

        <p className="text-center text-sm text-slate-400 mt-2">
          Remembered your password?{' '}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}
