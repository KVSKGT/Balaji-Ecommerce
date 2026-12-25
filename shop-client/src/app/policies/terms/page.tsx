export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5 text-sm leading-relaxed text-slate-300 break-words">
      <h1 className="text-2xl sm:text-3xl font-bold text-amber-300">Terms & Conditions</h1>
      <p className="text-xs text-slate-500">Last updated: December 25, 2026</p>

      <p>
        By accessing or purchasing from Balaji Imitation Jewellery, you agree to these Terms & Conditions, governed by the laws of India and the Consumer Protection (E-Commerce) Rules, 2020.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">1. Product Representation</h2>
        <p className="text-slate-400">
          All items sold on this store are <strong>imitation / fashion jewellery</strong> unless explicitly stated otherwise — they are not solid gold, silver, or precious gemstones. Slight color or finish variations may occur due to lighting and screen differences.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">2. Pricing & Taxes</h2>
        <p className="text-slate-400">
          All prices are listed in Indian Rupees (INR / ₹) and are inclusive of applicable GST (HSN 7117 for imitation jewellery) as displayed on your downloadable tax invoice.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">3. Orders & Payments</h2>
        <p className="text-slate-400">
          Orders are confirmed only after successful payment verification via Razorpay. Unpaid, cancelled, or failed checkout attempts do not constitute placed orders and do not deduct inventory.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">4. Cancellations & Jurisdiction</h2>
        <p className="text-slate-400">
          There is <strong>no cancellation after purchase</strong>. Any dispute arising out of transactions shall be subject to the exclusive jurisdiction of the competent courts at the business&apos;s registered city in India.
        </p>
      </section>
    </div>
  )
}
