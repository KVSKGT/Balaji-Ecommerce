import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { NameOnboardingModal } from '@/components/NameOnboardingModal'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Balaji | Imitation Jewellery',
  description:
    'Discover handcrafted imitation jewellery for weddings, festivals, and everyday elegance at Balaji.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-950 text-slate-50 antialiased min-h-screen flex flex-col overflow-x-clip`}>
        <Navbar />
        <NameOnboardingModal />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  )
}
