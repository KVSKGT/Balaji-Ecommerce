import { HomeActions } from '@/components/HomeActions'

const HIGHLIGHTS = [
  {
    title: 'Bridal & Festive Sets',
    description:
      'Regal necklaces, chokers, and temple-inspired imitation sets crafted to shine at every wedding and celebration.',
  },
  {
    title: 'Bangles & Jhumkas',
    description:
      'From timeless kundan bangles to lightweight antique earrings, find statement pieces that complement every outfit.',
  },
  {
    title: 'Everyday Elegance',
    description:
      'Graceful, skin-friendly imitation designs with a lasting gold-tone finish — luxury looks without the heavy price tag.',
  },
]

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[65vh] sm:min-h-[75vh] text-center py-6 sm:py-10">
      <span className="mb-4 sm:mb-5 inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
        Balaji Imitation Jewellery
      </span>

      <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold tracking-tight mb-5 sm:mb-6 max-w-4xl leading-[1.15]">
        Timeless Shine, <br />
        <span className="bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
          Crafted for Every Occasion
        </span>
      </h1>

      <p className="text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mb-8 sm:mb-10 leading-relaxed px-1">
        Welcome to <span className="text-slate-100 font-semibold">Balaji</span> — your trusted destination for exquisite imitation jewellery. Explore heritage-inspired necklaces, jhumkas, bangles, and bridal sets designed to bring effortless grace to your everyday style and special moments.
      </p>

      <HomeActions />

      <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 max-w-5xl w-full text-left">
        {HIGHLIGHTS.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 hover:border-amber-500/40 transition-colors"
          >
            <h2 className="text-lg font-semibold text-amber-300 mb-2">
              {item.title}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
