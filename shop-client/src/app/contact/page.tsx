import { STORE_ADDRESS_DISPLAY, STORE_MAP_URL } from '@/lib/config'

export default function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-6 text-slate-300 break-words">
      <h1 className="text-2xl sm:text-3xl font-bold text-amber-300">Visit Our Store & Contact Us</h1>
      <p className="text-slate-400">
        Prefer to see our imitation jewellery in person before buying? Visit Balaji Imitation Jewellery at our store, or reach out with any question about an order or delivery.
      </p>

      <div
        id="store-location"
        className="rounded-xl border border-amber-500/30 bg-slate-900 p-4 sm:p-6 space-y-4 text-sm scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-amber-300 text-xs uppercase tracking-wider font-semibold">
              Store Location (Walk-in Purchases Welcome)
            </p>
            <p className="text-slate-100 font-semibold text-base mt-1">
              Balaji Imitation Jewellery
            </p>
            <p className="text-slate-300 mt-1">{STORE_ADDRESS_DISPLAY}</p>
          </div>
          {STORE_MAP_URL && (
            <a
              href={STORE_MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-semibold whitespace-nowrap hover:opacity-95 transition-opacity"
            >
              Open in Google Maps
            </a>
          )}
        </div>
        <p className="text-xs text-slate-400 border-t border-slate-800 pt-3">
          <strong className="text-slate-300">Store Hours:</strong> Monday – Saturday, 10:00 AM – 7:00 PM IST
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-6 space-y-4 text-sm">
        <div>
          <p className="text-slate-500 text-xs uppercase tracking-wider">Legal Business Name</p>
          <p className="text-slate-100 font-semibold mt-0.5">Balaji Imitation Jewellery</p>
        </div>
        <div>
          <p className="text-slate-500 text-xs uppercase tracking-wider">Email Support</p>
          <p className="text-slate-200 mt-0.5">tobeyspideymail2002@gmail.com</p>
        </div>
        <div>
          <p className="text-slate-500 text-xs uppercase tracking-wider">Phone / WhatsApp</p>
          <p className="text-slate-200 mt-0.5">+91-9640328677</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-2 text-sm">
        <h2 className="text-lg font-semibold text-slate-100">Grievance Officer</h2>
        <p className="text-slate-400">
          In accordance with the Consumer Protection (E-Commerce) Rules, 2020 and the Information Technology Act, 2000, grievances may be addressed to:
        </p>
        <p className="text-slate-200">
          <strong>Name:</strong> K.V.S.K<br />
          <strong>Email:</strong> tobeyspideymail2002@gmail.com<br />
          <strong>Response SLA:</strong> Acknowledged within 48 hours; resolved within 30 days.
        </p>
      </div>
    </div>
  )
}
