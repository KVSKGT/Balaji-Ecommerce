export default function ShippingPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5 text-sm leading-relaxed text-slate-300 break-words">
      <h1 className="text-2xl sm:text-3xl font-bold text-amber-300">Shipping & Delivery Policy</h1>
      <p className="text-xs text-slate-500">Last updated: December 25, 2026</p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">1. Dispatch Time</h2>
        <p className="text-slate-400">
          Confirmed orders are carefully inspected, packed, and dispatched within <strong>1–3 business days</strong> (excluding Sundays and public holidays).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">2. Shipping Charges & Delivery Timeline</h2>
        <p className="text-slate-400">
          Additional shipping charges may apply over and above the product purchase price for far-distance deliveries, including orders shipped to states outside <strong>Telangana</strong>.
        </p>
        <ul className="list-disc pl-5 space-y-1 text-slate-400">
          <li>Metro cities in India: <strong>3–5 business days</strong> after dispatch.</li>
          <li>Other serviceable towns/pincodes: <strong>5–8 business days</strong> after dispatch.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">3. Delivery Address Accuracy</h2>
        <p className="text-slate-400">
          Customers are responsible for providing a complete, accurate shipping address, pincode, and active phone number at checkout. Re-delivery charges resulting from incorrect addresses or missed deliveries may apply.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">4. Order Tracking</h2>
        <p className="text-slate-400">
          You can view your order status (Paid, Shipped, Delivered) anytime from the <strong>Orders</strong> page while signed in.
        </p>
      </section>
    </div>
  )
}
