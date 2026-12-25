import Link from 'next/link'

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950/90 mt-8 sm:mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 flex flex-col md:flex-row items-center justify-between gap-5 text-sm text-slate-400 text-center md:text-left">
        <div>
          <p className="font-semibold text-amber-300">Balaji Imitation Jewellery</p>
          <p className="text-xs text-slate-500 mt-1">
            © {new Date().getFullYear()} Balaji Imitation Jewellery. All rights reserved. Prices in INR (₹).
          </p>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-xs">
          <Link href="/contact" className="hover:text-white transition-colors">
            Contact Us
          </Link>
          <Link href="/policies/shipping" className="hover:text-white transition-colors">
            Shipping Policy
          </Link>
          <Link href="/policies/refund" className="hover:text-white transition-colors">
            Cancellation & Refund Policy
          </Link>
          <Link href="/policies/privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link href="/policies/terms" className="hover:text-white transition-colors">
            Terms & Conditions
          </Link>
        </nav>
      </div>
    </footer>
  )
}
