'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'

export function NameOnboardingModal() {
  const [needsName, setNeedsName] = useState(false)
  const [fullName, setFullName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    let active = true

    const checkSession = (session: { user?: { user_metadata?: Record<string, unknown> } } | null) => {
      if (!active || !session?.user) {
        setNeedsName(false)
        return
      }
      const existing = session.user.user_metadata?.full_name
      setNeedsName(!(typeof existing === 'string' && existing.trim().length > 0))
    }

    supabase.auth.getSession().then(({ data }) => checkSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      checkSession(session)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  if (!needsName) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = fullName.trim()
    if (trimmed.length < 2) {
      setError('Please enter your full name (at least 2 characters).')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const supabase = createClient()
      const { error: updateErr } = await supabase.auth.updateUser({
        data: { full_name: trimmed },
      })
      if (updateErr) {
        setError(updateErr.message)
        return
      }
      setNeedsName(false)
      window.dispatchEvent(new Event('profile-updated'))
    } catch {
      setError('Could not save your name right now. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Welcome to Balaji!</h2>
          <p className="text-sm text-slate-400 mt-1">
            Before you continue, please tell us your full name for your account and invoices.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-900/40 border border-red-500/40 text-red-200 text-xs">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="onboarding_full_name" className="block text-sm text-slate-300 mb-1.5">
            Full Name
          </label>
          <input
            id="onboarding_full_name"
            type="text"
            required
            autoFocus
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Priya Sharma"
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 focus:outline-none focus:border-amber-400"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-semibold hover:opacity-95 transition-opacity disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Continue'}
        </button>
      </form>
    </div>
  )
}
