'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { API_BASE_URL, ADMIN_EMAIL } from '@/lib/config'

async function extractErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const text = await response.text()
    if (!text) return fallback
    const parsed = JSON.parse(text)
    if (typeof parsed?.detail === 'string') return parsed.detail
    if (Array.isArray(parsed?.detail) && parsed.detail[0]?.msg) return parsed.detail[0].msg
    return text
  } catch {
    return fallback
  }
}

export async function createProduct(formData: FormData) {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session || session.user.email !== ADMIN_EMAIL) {
    redirect('/products?message=Unauthorized%20Admin%20Access')
  }

  const name = String(formData.get('name') || '').trim()
  const price = String(formData.get('price') || '').trim()
  const stockQuantity = String(formData.get('stock_quantity') || '0').trim()
  const categoryId = String(formData.get('category_id') || '').trim()
  const description = String(formData.get('description') || '').trim()

  if (!name || !price || Number(price) <= 0) {
    redirect(`/products/new?message=${encodeURIComponent('Please provide a valid name and price greater than 0.')}`)
  }
  const stockNum = Number(stockQuantity)
  if (!Number.isInteger(stockNum) || stockNum < 0) {
    redirect(`/products/new?message=${encodeURIComponent('Quantity must be a whole number of 0 or greater.')}`)
  }

  const backendFormData = new FormData()
  backendFormData.append('name', name)
  backendFormData.append('price', price)
  backendFormData.append('stock_quantity', String(stockNum))
  if (categoryId) {
    backendFormData.append('category_id', categoryId)
  }
  if (description) {
    backendFormData.append('description', description)
  }

  const image = formData.get('image') as File | null
  if (image && image.size > 0) {
    backendFormData.append('image', image)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: backendFormData,
    })
  } catch {
    redirect(`/products/new?message=${encodeURIComponent('Could not connect to the backend API server.')}`)
  }

  if (!response.ok) {
    const msg = await extractErrorMessage(response, 'Failed to create product')
    redirect(`/products/new?message=${encodeURIComponent(msg)}`)
  }

  revalidatePath('/products', 'layout')
  redirect('/products')
}

export async function updateProduct(productId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session || session.user.email !== ADMIN_EMAIL) {
    redirect('/products?message=Unauthorized%20Admin%20Access')
  }

  const name = String(formData.get('name') || '').trim()
  const price = String(formData.get('price') || '').trim()
  const stockQuantity = String(formData.get('stock_quantity') || '0').trim()
  const categoryId = String(formData.get('category_id') || '').trim()
  const description = String(formData.get('description') || '').trim()

  if (!name || !price || Number(price) <= 0) {
    redirect(`/products/${productId}/edit?message=${encodeURIComponent('Please provide a valid name and price greater than 0.')}`)
  }
  const stockNum = Number(stockQuantity)
  if (!Number.isInteger(stockNum) || stockNum < 0) {
    redirect(`/products/${productId}/edit?message=${encodeURIComponent('Quantity must be a whole number of 0 or greater.')}`)
  }

  const backendFormData = new FormData()
  backendFormData.append('name', name)
  backendFormData.append('price', price)
  backendFormData.append('stock_quantity', String(stockNum))
  if (categoryId) {
    backendFormData.append('category_id', categoryId)
  }
  if (description) {
    backendFormData.append('description', description)
  }

  const image = formData.get('image') as File | null
  if (image && image.size > 0) {
    backendFormData.append('image', image)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/products/${productId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: backendFormData,
    })
  } catch {
    redirect(`/products/${productId}/edit?message=${encodeURIComponent('Could not connect to the backend API server.')}`)
  }

  if (!response.ok) {
    const msg = await extractErrorMessage(response, 'Failed to update product')
    redirect(`/products/${productId}/edit?message=${encodeURIComponent(msg)}`)
  }

  revalidatePath('/products', 'layout')
  redirect('/products')
}
