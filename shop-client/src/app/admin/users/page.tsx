"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { API_BASE_URL, ADMIN_EMAIL } from "@/lib/config";
import { downloadGstInvoice } from "@/lib/invoice";

type OrderStatus = "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "PAID",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

interface AdminUser {
  id: string;
  name: string;
  email: string;
  created_at?: string | null;
  order_count: number;
  total_spent: number;
}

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
  status: OrderStatus | string;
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
    case "CANCELLED":
    case "FAILED":
      return "bg-red-900/50 text-red-300 border-red-500/40";
    default:
      return "bg-slate-800 text-slate-300 border-slate-700";
  }
}

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const normalized = iso.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const ordersSectionRef = useRef<HTMLElement>(null);
  const selectedRequestRef = useRef(0);

  useEffect(() => {
    const supabase = createClient();
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      if (session.user.email !== ADMIN_EMAIL) {
        router.replace("/products");
        return;
      }

      setToken(session.access_token);
      try {
        const res = await fetch(`${API_BASE_URL}/admin/users`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (res.status === 401) {
          router.push("/login?message=Please%20sign%20in%20again");
          return;
        }
        if (res.status === 403) {
          router.replace("/products");
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          setError(data?.detail || "Failed to load users.");
          return;
        }
        const data: AdminUser[] = await res.json();
        setUsers(data);
      } catch {
        setError("Could not reach the API server to load users.");
      } finally {
        setLoadingUsers(false);
      }
    };
    load();
  }, [router]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [users, search]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? null,
    [users, selectedUserId]
  );

  const handleSelectUser = async (userId: string) => {
    if (!token) return;
    const reqId = ++selectedRequestRef.current;
    setSelectedUserId(userId);
    setOrders([]);
    setError(null);
    setNotice(null);
    setLoadingOrders(true);
    if (window.innerWidth < 1024) {
      window.setTimeout(() => {
        ordersSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    }
    try {
      const res = await fetch(`${API_BASE_URL}/admin/users/${userId}/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (reqId !== selectedRequestRef.current) return;
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail || "Failed to load orders for this user.");
        return;
      }
      const data: Order[] = await res.json();
      setOrders(data);
    } catch {
      if (reqId !== selectedRequestRef.current) return;
      setError("Network error while loading orders.");
    } finally {
      if (reqId === selectedRequestRef.current) {
        setLoadingOrders(false);
      }
    }
  };

  const handleUpdateStatus = async (orderId: number, status: OrderStatus) => {
    if (!token) return;
    setError(null);
    setNotice(null);
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail || "Failed to update order status.");
        return;
      }
      const updated: Order = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setNotice(`Order #${orderId} updated to ${updated.status}.`);
    } catch {
      setError("Network error while updating order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (loadingUsers) {
    return (
      <div className="container mx-auto py-12 text-center text-slate-300 text-lg">
        Loading customers...
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-100">Customers & Orders</h1>
          <p className="text-sm text-slate-400 mt-1">
            Select a customer to view their order history and update delivery status.
          </p>
        </div>
        <span className="inline-flex items-center self-start px-3 py-1 rounded-full text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300">
          {users.length} {users.length === 1 ? "Customer" : "Customers"}
        </span>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/40 border border-red-500/50 text-red-200 rounded-lg text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 p-4 bg-emerald-900/40 border border-emerald-500/50 text-emerald-200 rounded-lg text-sm">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Users list */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-900 overflow-hidden flex flex-col max-h-72 lg:max-h-[75vh]">
          <div className="p-4 border-b border-slate-800">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name or email..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="divide-y divide-slate-800 overflow-y-auto flex-1">
            {filteredUsers.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-400">
                No customers found.
              </div>
            ) : (
              filteredUsers.map((u) => {
                const isSelected = u.id === selectedUserId;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleSelectUser(u.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-indigo-600/20 border-l-2 border-indigo-400"
                        : "hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-100 truncate">
                        {u.name}
                      </p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {u.email}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300">
                        {u.order_count} {u.order_count === 1 ? "order" : "orders"}
                      </span>
                      <p className="text-xs text-indigo-400 mt-1 font-medium">
                        ₹{Number(u.total_spent).toFixed(2)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right column: Selected user's orders */}
        <section ref={ordersSectionRef} className="lg:col-span-8 scroll-mt-20">
          {!selectedUser ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
              Select a customer from the left to inspect their orders and delivery status.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-100">{selectedUser.name}</h2>
                  <p className="text-sm text-slate-400">{selectedUser.email}</p>
                </div>
                <div className="text-sm text-slate-400 sm:text-right">
                  <p>
                    Joined:{" "}
                    <span className="text-slate-200">{formatDate(selectedUser.created_at)}</span>
                  </p>
                  <p>
                    Total spent:{" "}
                    <span className="text-indigo-400 font-semibold">
                      ₹{Number(selectedUser.total_spent).toFixed(2)}
                    </span>
                  </p>
                </div>
              </div>

              {loadingOrders ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
                  Loading orders for {selectedUser.name}...
                </div>
              ) : orders.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
                  {selectedUser.name} hasn&apos;t placed any orders yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const isDelivered = order.status.toUpperCase() === "DELIVERED";
                    const isUpdating = updatingOrderId === order.id;

                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden"
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 sm:px-5 py-4 bg-slate-950/60 border-b border-slate-800">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            <span className="font-semibold text-slate-100">
                              Order #{order.id}
                            </span>
                            <span className="text-slate-400 text-xs sm:text-sm">
                              {formatDate(order.created_at)}
                            </span>
                            {order.invoice_number && (
                              <span className="text-xs text-slate-500 font-mono break-all">
                                Invoice: {order.invoice_number}
                              </span>
                            )}
                            {order.razorpay_order_id && (
                              <span className="text-xs text-slate-500 font-mono break-all">
                                Ref: {order.razorpay_order_id}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getStatusBadgeClasses(
                                order.status
                              )}`}
                            >
                              {isDelivered ? "DELIVERED" : `${order.status.toUpperCase()} · Not Delivered`}
                            </span>
                            <span className="text-base font-bold text-indigo-400 ml-1">
                              ₹{Number(order.total_amount).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-800">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-4 px-5 py-3.5"
                            >
                              {item.product?.image_url ? (
                                <img
                                  src={item.product.image_url}
                                  alt={item.product.name}
                                  className="w-14 h-14 object-cover rounded-lg border border-slate-800 shrink-0"
                                />
                              ) : (
                                <div className="w-14 h-14 bg-slate-800 rounded-lg flex items-center justify-center text-slate-500 text-[11px] shrink-0">
                                  No Image
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm text-slate-100 truncate">
                                  {item.product?.name || `Product #${item.product_id}`}
                                </p>
                                <p className="text-xs text-slate-400">
                                  Qty {item.quantity} × ₹{Number(item.price).toFixed(2)}
                                </p>
                              </div>
                              <div className="text-sm font-semibold text-slate-200">
                                ₹{(Number(item.price) * item.quantity).toFixed(2)}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="px-4 sm:px-5 py-3 bg-slate-950/40 border-t border-slate-800 space-y-2.5">
                          {order.shipping_address && (
                            <p className="text-xs text-slate-400 break-words">
                              <span className="text-slate-300 font-medium">Ship to:</span>{" "}
                              {order.shipping_name} ({order.shipping_phone}) — {order.shipping_address}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <label className="flex items-center gap-2 text-xs text-slate-400">
                              <span>Update status:</span>
                              <select
                                value={order.status.toUpperCase()}
                                disabled={isUpdating}
                                onChange={(e) =>
                                  handleUpdateStatus(order.id, e.target.value as OrderStatus)
                                }
                                className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                              >
                                {ORDER_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!token) return;
                                  downloadGstInvoice(order.id, token).catch((err) =>
                                    setError(err instanceof Error ? err.message : "Failed to load invoice.")
                                  );
                                }}
                                className="px-3 py-1.5 rounded-md border border-indigo-500/40 bg-indigo-950/50 hover:bg-indigo-900/60 text-indigo-200 text-xs font-medium transition-colors"
                              >
                                GST Invoice
                              </button>
                              {!isDelivered && (
                                <button
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() => handleUpdateStatus(order.id, "DELIVERED")}
                                  className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors disabled:opacity-50"
                                >
                                  {isUpdating ? "Updating..." : "Mark as Delivered"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
