import { API_BASE_URL } from './config'

export interface GstInvoiceData {
  invoice_number: string
  order_id: number
  order_date: string
  status: string
  razorpay_order_id?: string | null
  razorpay_payment_id?: string | null
  seller: {
    name: string
    gstin: string
    address: string
    email: string
    phone: string
  }
  customer: {
    name: string
    phone: string
    address: string
  }
  hsn_code: string
  gst_rate_percent: number
  items: Array<{
    name: string
    quantity: number
    unit_price: number
    line_total: number
  }>
  summary: {
    taxable_value: number
    cgst_rate: number
    cgst_amount: number
    sgst_rate: number
    sgst_amount: number
    total_tax: number
    grand_total: number
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function downloadGstInvoice(orderId: number, token: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/orders/${orderId}/invoice`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(data?.detail || 'Failed to generate invoice.')
  }
  const inv: GstInvoiceData = await res.json()

  const rowsHtml = inv.items
    .map(
      (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(inv.hsn_code)}</td>
        <td class="num">${item.quantity}</td>
        <td class="num">₹${item.unit_price.toFixed(2)}</td>
        <td class="num">₹${item.line_total.toFixed(2)}</td>
      </tr>`
    )
    .join('')

  const dateStr = new Date(inv.order_date.endsWith('Z') ? inv.order_date : `${inv.order_date}Z`)
    .toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice ${escapeHtml(inv.invoice_number)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111827; margin: 0; padding: 32px; background: #f9fafb; }
    .sheet { max-width: 800px; margin: 0 auto; background: #fff; padding: 32px; border: 1px solid #e5e7eb; border-radius: 8px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 16px; margin-bottom: 20px; }
    h1 { margin: 0; font-size: 22px; color: #92400e; }
    .meta { text-align: right; font-size: 13px; }
    .cols { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
    th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; }
    th { background: #f3f4f6; }
    .num { text-align: right; }
    .totals { width: 320px; margin-left: auto; font-size: 13px; }
    .totals td { border: none; padding: 4px 8px; }
    .totals .grand td { border-top: 2px solid #111827; font-weight: bold; font-size: 15px; padding-top: 8px; }
    .note { margin-top: 24px; font-size: 11px; color: #4b5563; border-top: 1px solid #e5e7eb; padding-top: 12px; }
    .print-btn { margin-bottom: 16px; padding: 8px 16px; background: #111827; color: #fff; border: none; border-radius: 6px; cursor: pointer; }
    @media print { .print-btn { display: none; } body { background: #fff; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    <div class="header">
      <div>
        <h1>${escapeHtml(inv.seller.name)}</h1>
        <p style="margin:4px 0;font-size:12px;">TAX INVOICE (Original for Recipient)</p>
        <p style="margin:2px 0;font-size:12px;">GSTIN: ${escapeHtml(inv.seller.gstin)}</p>
      </div>
      <div class="meta">
        <div><strong>Invoice #:</strong> ${escapeHtml(inv.invoice_number)}</div>
        <div><strong>Order #:</strong> ${inv.order_id}</div>
        <div><strong>Date:</strong> ${escapeHtml(dateStr)}</div>
        <div><strong>Payment ID:</strong> ${escapeHtml(inv.razorpay_payment_id || inv.razorpay_order_id || '—')}</div>
      </div>
    </div>
    <div class="cols">
      <div>
        <strong>Sold By:</strong><br />
        ${escapeHtml(inv.seller.name)}<br />
        ${escapeHtml(inv.seller.address)}<br />
        Email: ${escapeHtml(inv.seller.email)}<br />
        Phone: ${escapeHtml(inv.seller.phone)}
      </div>
      <div>
        <strong>Bill / Ship To:</strong><br />
        ${escapeHtml(inv.customer.name)}<br />
        ${escapeHtml(inv.customer.address)}<br />
        Phone: ${escapeHtml(inv.customer.phone)}
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Item Description</th>
          <th>HSN</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <table class="totals">
      <tr><td>Taxable Value</td><td class="num">₹${inv.summary.taxable_value.toFixed(2)}</td></tr>
      <tr><td>CGST (${inv.summary.cgst_rate}%)</td><td class="num">₹${inv.summary.cgst_amount.toFixed(2)}</td></tr>
      <tr><td>SGST (${inv.summary.sgst_rate}%)</td><td class="num">₹${inv.summary.sgst_amount.toFixed(2)}</td></tr>
      <tr class="grand"><td>Grand Total (Incl. GST ${inv.gst_rate_percent}%)</td><td class="num">₹${inv.summary.grand_total.toFixed(2)}</td></tr>
    </table>
    <div class="note">
      Note: No cancellation or refund after purchase except for verified damaged/wrong items reported within 48 hours of delivery. This is a computer-generated invoice and does not require a physical signature.
    </div>
  </div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const popup = window.open(url, '_blank', 'noopener,noreferrer')
  if (!popup) {
    const a = document.createElement('a')
    a.href = url
    a.download = `${inv.invoice_number}.html`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
