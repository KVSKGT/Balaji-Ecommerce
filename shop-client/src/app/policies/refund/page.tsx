export default function RefundPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5 text-sm leading-relaxed text-slate-300 break-words">
      <h1 className="text-2xl sm:text-3xl font-bold text-amber-300">Cancellation & Refund Policy</h1>
      <p className="text-xs text-slate-500">Last updated: December 25, 2026</p>

      <div className="p-4 rounded-lg border border-amber-500/40 bg-amber-950/30 text-amber-200">
        <strong>No Cancellation After Purchase:</strong> Once a payment is completed and an order is placed, it cannot be cancelled, modified, or refunded for change of mind.
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">1. Damaged or Incorrect Items</h2>
        <p className="text-slate-400">
          If you receive a damaged, defective, or wrong item, please contact us at <strong>tobeyspideymail2002@gmail.com</strong> within <strong>48 hours of delivery</strong> along with your order number, invoice number, and an uncut <strong>parcel unboxing video</strong> showing the issue.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">2. Approved Refunds / Replacements</h2>
        <p className="text-slate-400">
          For verified transit-damage or wrong-item claims, we will provide a replacement or process a refund to the original payment method within <strong>5–7 business days</strong> after verification (subject to bank/Razorpay settlement timelines).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">3. Non-Returnable Conditions</h2>
        <p className="text-slate-400">
          For hygiene and quality reasons, worn jewellery, items without original packaging, or claims raised after 48 hours of delivery are not eligible for return or refund.
        </p>
      </section>
    </div>
  )
}
