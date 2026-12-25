'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { API_BASE_URL, ADMIN_EMAIL, STORE_LOCATION_LABEL, STORE_MAP_URL } from '@/lib/config'

interface CartItemCountRow {
  quantity: number
}

export function Navbar() {
  const pathname = usePathname()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [displayName, setDisplayName] = useState<string | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [cartCount, setCartCount] = useState<number>(0)
  const [ready, setReady] = useState(false)

  const isAdmin = userEmail === ADMIN_EMAIL

  const fetchCartCount = useCallback(async (token: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/cart`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return
      const items: CartItemCountRow[] = await res.json()
      const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
      setCartCount(totalQty)
    } catch {
      // Non-fatal
    }
  }, [])

  useEffect(() => {
    const supabase = createClient()
    let active = true

    const syncFromSession = (
      session: {
        access_token?: string
        user?: { email?: string; user_metadata?: Record<string, unknown> }
      } | null
    ) => {
      if (!active) return
      const email = session?.user?.email ?? null
      const metaName = session?.user?.user_metadata?.full_name
      const resolvedName =
        typeof metaName === 'string' && metaName.trim() ? metaName.trim() : email
      setUserEmail(email)
      setDisplayName(resolvedName)
      setAccessToken(session?.access_token ?? null)
      setReady(true)
    }

    supabase.auth.getSession().then(({ data }) => syncFromSession(data.session))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      syncFromSession(session)
    })

    const onProfileUpdated = () => {
      supabase.auth.getSession().then(({ data }) => syncFromSession(data.session))
    }
    window.addEventListener('profile-updated', onProfileUpdated)

    return () => {
      active = false
      subscription.unsubscribe()
      window.removeEventListener('profile-updated', onProfileUpdated)
    }
  }, [pathname])

  useEffect(() => {
    if (!accessToken || isAdmin) {
      return
    }
    const timer = window.setTimeout(() => {
      void fetchCartCount(accessToken)
    }, 0)

    const onCartUpdated = () => {
      void fetchCartCount(accessToken)
    }
    window.addEventListener('cart-updated', onCartUpdated)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('cart-updated', onCartUpdated)
    }
  }, [accessToken, isAdmin, fetchCartCount])

  const navLinkClass = (href: string) =>
    `inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
      pathname === href
        ? 'bg-slate-800/80 text-blue-400'
        : 'text-slate-300 hover:text-white hover:bg-slate-900'
    }`

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-950/85 backdrop-blur supports-[backdrop-filter]:bg-slate-950/70">
      <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href="/"
            className="font-bold text-xl tracking-wide bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent whitespace-nowrap shrink-0"
          >
            BALAJI
          </Link>

          <nav className="flex items-center gap-1">
            <Link href="/" className={navLinkClass('/')}>
              Home
            </Link>
            <Link href="/products" className={navLinkClass('/products')}>
              Products
            </Link>
            {STORE_MAP_URL ? (
              <a
                href={STORE_MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium whitespace-nowrap text-amber-300 hover:text-amber-200 hover:bg-slate-900 transition-colors"
                title="Visit our store"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>{STORE_LOCATION_LABEL}</span>
              </a>
            ) : (
              <Link
                href="/contact#store-location"
                className={`${navLinkClass('/contact')} text-amber-300 hover:text-amber-200`}
                title="Visit our store"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>{STORE_LOCATION_LABEL}</span>
              </Link>
            )}
            {ready && userEmail && isAdmin && (
              <>
                <Link href="/admin/users" className={navLinkClass('/admin/users')}>
                  Users
                </Link>
                <Link href="/products/new" className={navLinkClass('/products/new')}>
                  Add Product
                </Link>
              </>
            )}
            {ready && userEmail && !isAdmin && (
              <>
                <Link href="/orders" className={navLinkClass('/orders')}>
                  Orders
                </Link>
                <Link href="/cart" className={navLinkClass('/cart')}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    fill="currentColor"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .49.598l-1 5a.5.5 0 0 1-.465.401l-9.397.472L4.415 11H13a.5.5 0 0 1 0 1H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5zM3.102 4l.84 4.479 9.144-.459L13.89 4H3.102zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-7 1a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" />
                  </svg>
                  <span>Cart</span>
                  {cartCount > 0 && (
                    <span className="ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold leading-none">
                      {cartCount}
                    </span>
                  )}
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!ready ? (
            <div className="h-9 w-24" aria-hidden="true" />
          ) : userEmail ? (
            <>
              <div className="hidden sm:flex items-center gap-2 pr-3 border-r border-slate-800 h-6">
                {isAdmin && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Admin
                  </span>
                )}
                <span className="text-sm text-slate-300 max-w-[200px] truncate" title={userEmail}>
                  {displayName}
                </span>
              </div>
              <form action="/auth/signout" method="post" className="flex items-center">
                <button
                  type="submit"
                  className="inline-flex items-center h-9 px-3.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800 transition-colors whitespace-nowrap"
                >
                  Logout
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-md transition-colors whitespace-nowrap"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
