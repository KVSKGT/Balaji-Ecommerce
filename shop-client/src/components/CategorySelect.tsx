'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { API_BASE_URL } from '@/lib/config'

export interface CategoryOption {
  id: number
  name: string
  slug?: string
}

interface CategorySelectProps {
  initialCategories: CategoryOption[]
  defaultValue?: string | number | null
  name?: string
  id?: string
}

export function CategorySelect({
  initialCategories,
  defaultValue = '',
  name = 'category_id',
  id = 'category_id',
}: CategorySelectProps) {
  const [categories, setCategories] = useState<CategoryOption[]>(initialCategories)
  const [value, setValue] = useState<string>(
    defaultValue !== null && defaultValue !== undefined ? String(defaultValue) : ''
  )
  const [loading, setLoading] = useState(initialCategories.length === 0)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const loadCategories = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)
    const maxAttempts = 6

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      if (!mountedRef.current) return
      try {
        const res = await fetch(`${API_BASE_URL}/categories`, { cache: 'no-store' })
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        const data: CategoryOption[] = await res.json()
        if (!mountedRef.current) return
        setCategories(data)
        setLoading(false)
        return
      } catch {
        if (attempt < maxAttempts - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 4000))
        }
      }
    }

    if (mountedRef.current) {
      setLoading(false)
      setError('Could not load categories. The server may still be waking up.')
    }
  }, [])

  useEffect(() => {
    if (initialCategories.length === 0) {
      const timer = window.setTimeout(() => {
        void loadCategories()
      }, 0)
      return () => window.clearTimeout(timer)
    }
  }, [initialCategories.length, loadCategories])

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-slate-300">
          Category
        </label>
        {loading && (
          <span className="text-xs text-amber-300">Loading categories...</span>
        )}
        {error && (
          <button
            type="button"
            onClick={() => void loadCategories()}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 underline"
          >
            Retry
          </button>
        )}
      </div>

      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500 transition-colors text-slate-100"
      >
        <option value="" className="bg-slate-950 text-slate-300">
          {loading && categories.length === 0 ? 'Loading categories...' : 'Select a category...'}
        </option>
        {categories.map((cat) => (
          <option
            key={cat.id}
            value={String(cat.id)}
            className="bg-slate-950 text-slate-100"
          >
            {cat.name}
          </option>
        ))}
      </select>

      {error && (
        <p className="text-xs text-amber-300">{error}</p>
      )}
    </div>
  )
}
