'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { API_BASE_URL, ADMIN_EMAIL } from '@/lib/config'

export async function createProduct(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: { session } } = await supabase.auth.getSession()

  if (!user || !session || user.email !== ADMIN_EMAIL) {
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
  if (Number(stockQuantity) < 0 || Number.isNaN(Number(stockQuantity))) {
    redirect(`/products/new?message=${encodeURIComponent('Quantity must be 0 or greater.')}`)
  }

  const backendFormData = new FormData()
  backendFormData.append('name', name)
  backendFormData.append('price', price)
  backendFormData.append('stock_quantity', stockQuantity)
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
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: backendFormData,
    })
  } catch {
    redirect(`/products/new?message=${encodeURIComponent('Could not connect to the backend API server.')}`)
  }

  if (!response.ok) {
    const errorText = await response.text()
    redirect(`/products/new?message=${encodeURIComponent(errorText || 'Failed to create product')}`)
  }

  revalidatePath('/products', 'layout')
  redirect('/products')
}

export async function updateProduct(productId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: { session } } = await supabase.auth.getSession()

  if (!user || !session || user.email !== ADMIN_EMAIL) {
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
  if (Number(stockQuantity) < 0 || Number.isNaN(Number(stockQuantity))) {
    redirect(`/products/${productId}/edit?message=${encodeURIComponent('Quantity must be 0 or greater.')}`)
  }

  const backendFormData = new FormData()
  backendFormData.append('name', name)
  backendFormData.append('price', price)
  backendFormData.append('stock_quantity', stockQuantity)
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
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: backendFormData,
    })
  } catch {
    redirect(`/products/${productId}/edit?message=${encodeURIComponent('Could not connect to the backend API server.')}`)
  }

  if (!response.ok) {
    const errorText = await response.text()
    redirect(`/products/${productId}/edit?message=${encodeURIComponent(errorText || 'Failed to update product')}`)
  }

  revalidatePath('/products', 'layout')
  redirect('/products')
}
