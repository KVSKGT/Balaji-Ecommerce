'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { API_BASE_URL, ADMIN_EMAIL } from '@/lib/config'

interface CategoryRecord {
  id: number
  name: string
  slug: string
}

interface ProductRecord {
  id: number
  name: string
  description?: string | null
  price: number
  stock_quantity: number
  image_url?: string | null
  category_id?: number | null
  category?: CategoryRecord | null
}

function ProductCard({
  product,
  isAdmin,
  onDeleted,
}: {
  product: ProductRecord
  isAdmin: boolean
  onDeleted: (id: number) => void
}) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [justAdded, setJustAdded] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [feedbackIsError, setFeedbackIsError] = useState(false)

  const price = Number(product.price ?? 0)
  const stockQty = Number(product.stock_quantity ?? 0)
  const isOutOfStock = stockQty <= 0

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this product?')) return
    setIsDeleting(true)
    setFeedback(null)
    setFeedbackIsError(false)
    try {
      const supabase = createClient()
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) {
        setFeedback('Please login again')
        setFeedbackIsError(true)
        setIsDeleting(false)
        return
      }

      const res = await fetch(`${API_BASE_URL}/products/${product.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        onDeleted(product.id)
      } else {
        const body = await res.json().catch(() => null)
        setFeedback(body?.detail || 'Failed to delete product')
        setFeedbackIsError(true)
        setIsDeleting(false)
      }
    } catch {
      setFeedback('Error deleting product')
      setFeedbackIsError(true)
      setIsDeleting(false)
    }
  }

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      setFeedback('This item is out of stock.')
      setFeedbackIsError(true)
      return
    }
    setIsAdding(true)
    setFeedback(null)
    setFeedbackIsError(false)
    try {
      const supabase = createClient()
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) {
        setFeedback('Please login to add to cart')
        setFeedbackIsError(true)
        return
      }

      const res = await fetch(`${API_BASE_URL}/cart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ product_id: product.id, quantity: 1 }),
      })

      if (res.ok) {
        setJustAdded(true)
        setFeedback('Added to cart!')
        setFeedbackIsError(false)
        window.dispatchEvent(new Event('cart-updated'))
        setTimeout(() => setJustAdded(false), 2000)
      } else {
        const body = await res.json().catch(() => null)
        setFeedback(body?.detail || 'Out of stock / failed to add to cart')
        setFeedbackIsError(true)
      }
    } catch {
      setFeedback('Error adding to cart')
      setFeedbackIsError(true)
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition-all flex flex-col group h-full relative">
      {isAdmin && (
        <div className="absolute top-2 right-2 z-10 flex items-center gap-2">
          <Link
            href={`/products/${product.id}/edit`}
            className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-full shadow-lg transition-colors"
            title="Edit Product"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-full shadow-lg transition-colors disabled:opacity-50"
            title="Delete Product"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
          </button>
        </div>
      )}

      <div className="aspect-square bg-slate-800 relative">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-600">
            No Image
          </div>
        )}
        {product.category?.name && (
          <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-950/80 border border-slate-700 text-amber-300 backdrop-blur">
            {product.category.name}
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-lg text-slate-100 mb-1">{product.name}</h3>
        <p className="text-sm text-slate-400 mb-3 line-clamp-2 flex-1">{product.description}</p>

        <div className="mb-3">
          {isOutOfStock ? (
            <span className="inline-block px-2 py-0.5 text-xs font-semibold rounded-full bg-red-900/50 text-red-300 border border-red-500/40">
              Out of Stock
            </span>
          ) : (
            <span className="inline-block px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-900/40 text-emerald-300 border border-emerald-500/30">
              {stockQty <= 3 ? `Only ${stockQty} left` : `In stock: ${stockQty}`}
            </span>
          )}
        </div>

        {feedback && (
          <div
            className={`text-xs mb-2 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border ${
              feedbackIsError
                ? 'bg-red-950/60 border-red-500/40 text-red-200'
                : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <span>{feedback}</span>
            {!feedbackIsError && (
              <Link href="/cart" className="font-semibold underline whitespace-nowrap hover:text-white">
                View Cart →
              </Link>
            )}
          </div>
        )}

        <div className="flex items-center justify-between mt-auto">
          <span className="font-bold text-xl text-amber-300">₹{price.toFixed(2)}</span>
          {!isAdmin && (
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAdding || isOutOfStock}
              className={`text-sm px-3 py-1.5 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                isOutOfStock
                  ? 'bg-slate-800 text-slate-500'
                  : justAdded
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 hover:bg-indigo-600 text-slate-100'
              }`}
            >
              {isOutOfStock ? 'Out of Stock' : isAdding ? 'Adding...' : justAdded ? '✓ Added' : 'Add to Cart'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ProductsPage() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [products, setProducts] = useState<ProductRecord[]>([])
  const [categories, setCategories] = useState<CategoryRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategories, setSelectedCategories] = useState<number[]>([])
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getSession().then(({ data }) => {
      setIsAdmin(data.session?.user?.email === ADMIN_EMAIL)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(session?.user?.email === ADMIN_EMAIL)
    })

    fetch(`${API_BASE_URL}/categories`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: CategoryRecord[]) => setCategories(data))
      .catch(() => setCategories([]))

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const fetchProducts = useCallback(async () => {
    setError(null)
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (selectedCategories.length > 0) params.set('category_ids', selectedCategories.join(','))
    if (minPrice.trim() && !Number.isNaN(Number(minPrice))) params.set('min_price', minPrice.trim())
    if (maxPrice.trim() && !Number.isNaN(Number(maxPrice))) params.set('max_price', maxPrice.trim())

    const qs = params.toString()
    try {
      const res = await fetch(`${API_BASE_URL}/products${qs ? `?${qs}` : ''}`)
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        setError(data?.detail || 'Failed to load products.')
        return
      }
      const data: ProductRecord[] = await res.json()
      setProducts(data)
    } catch {
      setError('Could not reach the backend API server.')
    } finally {
      setLoading(false)
    }
  }, [searchQuery, selectedCategories, minPrice, maxPrice])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchProducts()
    }, 150)
    return () => window.clearTimeout(timer)
  }, [fetchProducts])

  const toggleCategory = (catId: number) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    )
  }

  const hasFilters = Boolean(
    searchQuery.trim() || selectedCategories.length > 0 || minPrice.trim() || maxPrice.trim()
  )

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedCategories([])
    setMinPrice('')
    setMaxPrice('')
  }

  const activeFilterCount =
    selectedCategories.length + (minPrice.trim() ? 1 : 0) + (maxPrice.trim() ? 1 : 0)

  return (
    <div className="py-3 sm:py-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-100">Collection</h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore Balaji&apos;s handcrafted imitation jewellery.
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/products/new"
            className="inline-flex items-center justify-center self-start sm:self-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors text-sm font-medium text-white whitespace-nowrap"
          >
            + New Product
          </Link>
        )}
      </div>

      {/* Mobile Search + Collapsible Filters Toggle */}
      <div className="md:hidden mb-4 flex items-center gap-2">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search jewellery..."
          className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500 text-slate-50"
        />
        <button
          type="button"
          onClick={() => setFiltersOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 shrink-0 px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-900 text-sm font-medium text-slate-200 hover:bg-slate-800"
        >
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-6 md:gap-8">
        <aside
          className={`${
            filtersOpen ? 'block' : 'hidden'
          } md:block w-full md:w-64 space-y-6 md:space-y-8 shrink-0 rounded-xl md:rounded-none border border-slate-800 md:border-0 bg-slate-900/70 md:bg-transparent p-4 md:p-0`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 md:pb-4">
            <h3 className="font-semibold text-slate-300 uppercase tracking-wider text-sm">Filters</h3>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Clear
            </button>
          </div>

          <div className="hidden md:block">
            <h3 className="font-semibold mb-3 text-slate-300 uppercase tracking-wider text-sm">Search</h3>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jewellery..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-50"
            />
          </div>

          {categories.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3 text-slate-300 uppercase tracking-wider text-sm">Category</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer hover:text-white py-0.5">
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(cat.id)}
                        onChange={() => toggleCategory(cat.id)}
                        className="rounded border-slate-700 bg-slate-900 text-indigo-600"
                      />
                      <span>{cat.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="font-semibold mb-3 text-slate-300 uppercase tracking-wider text-sm">Price Range (₹)</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min"
                className="w-full min-w-0 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-50"
              />
              <span className="text-slate-500 shrink-0">to</span>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max"
                className="w-full min-w-0 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-50"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen(false)}
            className="md:hidden w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            Show Results
          </button>
        </aside>

        <main className="flex-1 min-w-0">
          {error && (
            <div className="mb-6 p-4 bg-red-900/40 border border-red-500/50 text-red-200 rounded-lg text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-10 text-center text-slate-400">Loading collection...</div>
          ) : products.length === 0 ? (
            <div className="p-8 sm:p-10 bg-slate-900 border border-slate-800 rounded-xl text-center text-slate-400">
              {hasFilters
                ? 'No jewellery pieces found matching your search or filters.'
                : 'No jewellery pieces added yet. Check back soon!'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isAdmin={isAdmin}
                  onDeleted={(id) => setProducts((prev) => prev.filter((p) => p.id !== id))}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
