import Link from 'next/link'
import { redirect } from 'next/navigation'
import { updateProduct } from '@/app/products/new/actions'
import { createClient } from '@/utils/supabase/server'
import { API_BASE_URL, ADMIN_EMAIL } from '@/lib/config'
import { ImageDropzone } from '@/components/ImageDropzone'
import { CategorySelect, type CategoryOption } from '@/components/CategorySelect'
import { SubmitButton } from '@/components/SubmitButton'

interface ProductDetail {
  id: number
  name: string
  description?: string | null
  price: number
  stock_quantity: number
  category_id?: number | null
  image_url?: string | null
}

async function fetchCategories(): Promise<CategoryOption[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/categories`, { cache: 'no-store' })
    if (!res.ok) return []
    return await res.json()
  } catch {
    return []
  }
}

async function fetchProduct(id: string): Promise<{ product: ProductDetail | null; unavailable: boolean }> {
  try {
    const res = await fetch(`${API_BASE_URL}/products/${id}`, { cache: 'no-store' })
    if (res.status === 404) return { product: null, unavailable: false }
    if (!res.ok) return { product: null, unavailable: true }
    return { product: await res.json(), unavailable: false }
  } catch {
    return { product: null, unavailable: true }
  }
}

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ message?: string }>
}) {
  const { id } = await params
  const { message } = await searchParams
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const email = typeof data?.claims?.email === 'string' ? data.claims.email : null

  if (!email || email !== ADMIN_EMAIL) {
    redirect('/products')
  }

  const [{ product, unavailable }, categories] = await Promise.all([
    fetchProduct(id),
    fetchCategories(),
  ])

  if (!product) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-100">
          {unavailable ? 'Server Temporarily Unavailable' : 'Product Not Found'}
        </h1>
        <p className="text-slate-400">
          {unavailable
            ? 'The backend server may still be waking up. Please refresh in a few seconds.'
            : 'This product may have been removed.'}
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href={`/products/${id}/edit`}
            className="inline-block px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-100 font-medium text-sm"
          >
            Retry
          </Link>
          <Link
            href="/products"
            className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-white font-medium text-sm"
          >
            Back to Collection
          </Link>
        </div>
      </div>
    )
  }

  const action = updateProduct.bind(null, id)

  return (
    <div className="max-w-2xl mx-auto py-3 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold">Edit Product</h1>
        <Link href="/products" className="text-sm text-slate-400 hover:text-white">
          ← Back to Collection
        </Link>
      </div>

      <form action={action} className="bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-8 shadow-xl">
        {message && (
          <div className="mb-6 p-4 bg-red-900/50 border border-red-500/50 text-red-200 rounded-lg text-sm">
            {message}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-2">
              Product Name
            </label>
            <input
              id="name"
              name="name"
              required
              defaultValue={product.name}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="price" className="block text-sm font-medium text-slate-300 mb-2">
                Price (₹)
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="1"
                step="0.01"
                required
                defaultValue={product.price}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label htmlFor="stock_quantity" className="block text-sm font-medium text-slate-300 mb-2">
                Available Quantity
              </label>
              <input
                id="stock_quantity"
                name="stock_quantity"
                type="number"
                min="0"
                step="1"
                required
                defaultValue={product.stock_quantity}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          </div>

          <CategorySelect
            initialCategories={categories}
            defaultValue={product.category_id}
          />

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-2">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              defaultValue={product.description ?? ''}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
            />
          </div>

          <ImageDropzone
            name="image"
            label="Replace Product Image (optional)"
            initialImageUrl={product.image_url}
            helperText="PNG, JPG, WEBP up to 10MB — leave empty to keep the current image"
          />

          <div className="pt-4 flex justify-end gap-3">
            <Link
              href="/products"
              className="px-6 py-3 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors font-medium"
            >
              Cancel
            </Link>
            <SubmitButton label="Save Changes" pendingLabel="Saving Changes..." />
          </div>
        </div>
      </form>
    </div>
  )
}
