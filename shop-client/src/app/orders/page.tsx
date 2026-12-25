"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { API_BASE_URL, ADMIN_EMAIL } from "@/lib/config";
import { downloadGstInvoice } from "@/lib/invoice";

interface OrderItemProduct {
  id: number;
  name: string;
  price: number;
  image_url?: string | null;
}

interface OrderItem {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  product: OrderItemProduct;
}

interface Order {
  id: number;
  user_id: string;
  total_amount: number;
  razorpay_order_id?: string | null;
  invoice_number?: string | null;
  shipping_name?: string | null;
  shipping_phone?: string | null;
  shipping_address?: string | null;
  status: string;
  created_at: string;
  items: OrderItem[];
}

function getStatusBadgeClasses(status: string): string {
  switch (status.toUpperCase()) {
    case "DELIVERED":
      return "bg-emerald-900/50 text-emerald-300 border-emerald-500/40";
    case "SHIPPED":
      return "bg-sky-900/50 text-sky-300 border-sky-500/40";
    case "PAID":
      return "bg-indigo-900/50 text-indigo-300 border-indigo-500/40";
    case "PENDING":
      return "bg-amber-900/50 text-amber-300 border-amber-500/40";
    case "FAILED":
    case "CANCELLED":
      return "bg-red-900/50 text-red-300 border-red-500/40";
    default:
      return "bg-slate-800 text-slate-300 border-slate-700";
  }
}

function formatOrderDate(iso: string): string {
  const normalized = iso.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    const fetchOrders = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      if (session.user.email === ADMIN_EMAIL) {
        router.replace("/products");
        return;
      }
      setToken(session.access_token);

      try {
        const res = await fetch(`${API_BASE_URL}/orders`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (res.status === 401) {
          router.push("/login?message=Please%20sign%20in%20again");
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          setError(data?.detail || "Failed to load your orders.");
          return;
        }
        const data: Order[] = await res.json();
        setOrders(data);
      } catch {
        setError("Could not reach the API server to load your orders.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [router]);

  const handleInvoice = async (orderId: number) => {
    if (!token) return;
    setError(null);
    setDownloadingId(orderId);
    try {
      await downloadGstInvoice(orderId, token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate GST invoice.");
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 max-w-4xl text-center text-xl text-slate-300">
        Loading orders...
      </div>
    );
  }

  return (
    <div className="mx-auto py-3 sm:py-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-300 to-yellow-500">
          Your Orders
        </h1>
        <Link
          href="/products"
          className="text-sm text-indigo-400 hover:text-indigo-300 font-medium transition-colors whitespace-nowrap"
        >
          Continue Shopping →
        </Link>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-900/40 border border-red-500/50 text-red-200 rounded-lg text-sm">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="p-10 bg-slate-900 border border-slate-800 rounded-xl text-center">
          <p className="text-slate-400 text-lg mb-6">You haven&apos;t placed any orders yet.</p>
          <Link
            href="/products"
            className="inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {orders.map((order) => (
            <section
              key={order.id}
              className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-slate-950/60 border-b border-slate-800">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <div>
                    <span className="text-slate-500">Order </span>
                    <span className="font-semibold text-slate-100">#{order.id}</span>
                  </div>
                  <div className="text-slate-400 text-xs sm:text-sm">{formatOrderDate(order.created_at)}</div>
                  {order.invoice_number && (
                    <div className="text-xs text-slate-500 font-mono break-all">
                      Invoice: {order.invoice_number}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span
                    className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getStatusBadgeClasses(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>
                  <span className="text-lg font-bold text-amber-300">
                    ₹{Number(order.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-800">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-4">
                    {item.product?.image_url ? (
                      <img
                        src={item.product.image_url}
                        alt={item.product.name}
                        className="w-16 h-16 object-cover rounded-lg border border-slate-800 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-slate-800 rounded-lg flex items-center justify-center text-slate-500 text-xs shrink-0">
                        No Image
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-100 truncate">
                        {item.product?.name || `Product #${item.product_id}`}
                      </p>
                      <p className="text-sm text-slate-400">
                        Qty {item.quantity} × ₹{Number(item.price).toFixed(2)}
                      </p>
                    </div>
                    <div className="font-semibold text-slate-200">
                      ₹{(Number(item.price) * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-4 sm:px-6 py-3.5 bg-slate-950/40 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-400 break-words">
                  {order.shipping_address ? (
                    <>
                      <span className="text-slate-300 font-medium">Deliver to:</span>{" "}
                      {order.shipping_name} ({order.shipping_phone}) — {order.shipping_address}
                    </>
                  ) : (
                    <span>No shipping address recorded.</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={downloadingId === order.id}
                  onClick={() => handleInvoice(order.id)}
                  className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 rounded-md border border-indigo-500/40 bg-indigo-950/50 hover:bg-indigo-900/60 text-indigo-200 text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {downloadingId === order.id ? "Preparing..." : "Download GST Invoice"}
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
