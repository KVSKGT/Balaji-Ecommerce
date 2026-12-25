export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5 text-sm leading-relaxed text-slate-300 break-words">
      <h1 className="text-2xl sm:text-3xl font-bold text-amber-300">Privacy Policy</h1>
      <p className="text-xs text-slate-500">Last updated: December 25, 2026</p>

      <p>
        Balaji Imitation Jewellery (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) values your privacy and handles your personal data in accordance with India&apos;s Information Technology Act, 2000, the SPDI Rules, 2011, and applicable provisions of the Digital Personal Data Protection Act, 2023.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">1. Information We Collect</h2>
        <ul className="list-disc pl-5 space-y-1 text-slate-400">
          <li>Account information: full name and email address (managed securely via Supabase Authentication).</li>
          <li>Order & delivery details: recipient name, phone number, shipping address, and pincode (saved only with your consent; max 2 saved addresses per account, isolated from other users).</li>
          <li>Payment references: Razorpay order ID, payment ID, and signature. We <strong>never</strong> store your card number, CVV, UPI PIN, or banking password.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">2. How We Use Your Data</h2>
        <p className="text-slate-400">
          We use your information strictly to process and deliver orders, generate GST tax invoices, verify payments, prevent fraud, and provide customer support. We do not sell or rent personal information to third parties.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">3. Data Sharing & Security</h2>
        <p className="text-slate-400">
          Limited data is shared only with essential service providers (Razorpay for payment processing, Supabase for encrypted hosting, and courier partners for order delivery). Access to saved addresses and order records is restricted strictly to your authenticated account and authorized store administration.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">4. Your Rights & Contact</h2>
        <p className="text-slate-400">
          You may update or delete your saved addresses anytime at checkout, or request access/deletion of your account data by emailing <strong>tobeyspideymail2002@gmail.com</strong>.
        </p>
      </section>
    </div>
  )
}
