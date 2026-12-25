'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'

export function HomeActions() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  useEffect(() => {
    const supabase = createClient()
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session))
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(Boolean(session))
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto max-w-xs sm:max-w-none">
      <Link
        href="/products"
        className="px-7 py-3 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-semibold rounded-full hover:opacity-95 transition-all shadow-[0_0_25px_rgba(251,191,36,0.25)] text-center"
      >
        Explore Collection
      </Link>
      {signedIn === false && (
        <Link
          href="/login"
          className="px-7 py-3 bg-slate-800 text-white font-semibold rounded-full hover:bg-slate-700 transition-all border border-slate-700 text-center"
        >
          Sign In
        </Link>
      )}
    </div>
  )
}
