'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  const email = String(formData.get('email') || '').trim()
  const password = String(formData.get('password') || '')

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    redirect(`/login?message=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/', 'layout')
  redirect('/products')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const email = String(formData.get('email') || '').trim()
  const password = String(formData.get('password') || '')

  const hdrs = await headers()
  const origin = hdrs.get('origin') || ''
  const emailRedirectTo = origin ? `${origin}/auth/callback?next=/products` : undefined

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: emailRedirectTo ? { emailRedirectTo } : undefined,
  })

  if (error) {
    redirect(`/register?message=${encodeURIComponent(error.message)}`)
  }

  if (!data.session) {
    redirect(
      `/login?message=${encodeURIComponent('Account created! Please check your email inbox (and Spam folder) and click the confirmation link to verify your account.')}`
    )
  }

  revalidatePath('/', 'layout')
  redirect('/products')
}
