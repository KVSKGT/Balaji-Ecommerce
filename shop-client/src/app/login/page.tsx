import Link from 'next/link'
import { login } from './actions'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>
}) {
  const { message } = await searchParams

  return (
    <div className="flex-1 flex flex-col w-full max-w-md justify-center mx-auto mt-6 sm:mt-16">
      <form action={login} className="flex flex-col w-full gap-4 text-slate-50 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-xl">
        <h1 className="text-2xl sm:text-3xl font-bold mb-1">Welcome Back</h1>

        <label className="text-md" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          className="rounded-md px-4 py-2 bg-slate-900 border border-slate-700 focus:border-indigo-500 outline-none transition-colors"
          name="email"
          placeholder="you@example.com"
          required
        />

        <div className="flex items-center justify-between mt-2">
          <label className="text-md" htmlFor="password">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="password"
          className="rounded-md px-4 py-2 bg-slate-900 border border-slate-700 focus:border-indigo-500 outline-none transition-colors"
          type="password"
          name="password"
          placeholder="••••••••"
          required
        />

        <div className="flex flex-col gap-4 mt-6">
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-md px-4 py-2 transition-colors font-medium"
          >
            Sign In
          </button>

          <p className="text-center text-sm text-slate-400 mt-2">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
              Sign up here
            </Link>
          </p>
        </div>

        {message && (
          <p className="mt-4 p-4 bg-slate-800/50 text-slate-300 text-center rounded-md border border-slate-700">
            {message}
          </p>
        )}
      </form>
    </div>
  )
}
