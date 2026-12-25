import { createProduct } from './actions'
import { createClient } from '@/utils/supabase/server'
import { API_BASE_URL, ADMIN_EMAIL } from '@/lib/config'
import { redirect } from 'next/navigation'

interface CategoryOption {
  id: number
  name: string
  slug: string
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

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>
}) {
  const { message } = await searchParams
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const email = typeof data?.claims?.email === 'string' ? data.claims.email : null

  if (!email || email !== ADMIN_EMAIL) {
    redirect('/products')
  }

  const categories = await fetchCategories()

  return (
    <div className="max-w-2xl mx-auto py-3 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold">Add New Product</h1>
      </div>

      <form action={createProduct} className="bg-slate-900 border border-slate-800 rounded-xl p-5 sm:p-8 shadow-xl">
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
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors"
              placeholder="e.g. Kundan Bridal Necklace Set"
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
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="1499.00"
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
                defaultValue="10"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="category_id" className="block text-sm font-medium text-slate-300 mb-2">
              Category
            </label>
            <select
              id="category_id"
              name="category_id"
              defaultValue=""
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors text-slate-100"
            >
              <option value="">Select a category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-2">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
              placeholder="Material, plating, weight, occasion details..."
            />
          </div>

          <div>
            <label htmlFor="image" className="block text-sm font-medium text-slate-300 mb-2">
              Product Image
            </label>
            <div className="border-2 border-dashed border-slate-700 rounded-lg p-8 text-center hover:bg-slate-800/50 transition-colors cursor-pointer relative">
              <input
                id="image"
                type="file"
                name="image"
                accept="image/*"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="text-slate-400">
                <p className="font-medium text-slate-300">Click or drag image to upload</p>
                <p className="text-sm mt-1">PNG, JPG up to 10MB</p>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-8 rounded-lg transition-colors"
            >
              Create Product
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
