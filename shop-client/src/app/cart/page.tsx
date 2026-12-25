"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { createClient } from "@/utils/supabase/client";
import { API_BASE_URL, ADMIN_EMAIL } from "@/lib/config";

interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  product: {
    id: number;
    name: string;
    price: number;
    stock_quantity?: number;
    image_url?: string | null;
  };
}

interface SavedAddress {
  id: number;
  label?: string | null;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state: string;
  pincode: string;
}

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayErrorResponse {
  error?: { description?: string };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
  modal?: { ondismiss?: () => void };
  theme?: { color?: string };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", callback: (response: RazorpayErrorResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [useNewAddress, setUseNewAddress] = useState(true);
  const [saveAddress, setSaveAddress] = useState(true);

  const [label, setLabel] = useState("Home");
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    const fetchInitial = async () => {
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
      const metaName = session.user.user_metadata?.full_name;
      if (typeof metaName === "string" && metaName.trim()) {
        setRecipientName(metaName.trim());
      }

      try {
        const [cartRes, addrRes] = await Promise.all([
          fetch(`${API_BASE_URL}/cart`, {
            headers: { Authorization: `Bearer ${session.access_token}` },
          }),
          fetch(`${API_BASE_URL}/addresses`, {
            headers: { Authorization: `Bearer ${session.access_token}` },
          }),
        ]);

        if (cartRes.status === 401 || addrRes.status === 401) {
          router.push("/login?message=Please%20sign%20in%20again");
          return;
        }
        if (!cartRes.ok) {
          const data = await cartRes.json().catch(() => null);
          setError(data?.detail || "Failed to load your cart.");
          return;
        }
        const cartData: CartItem[] = await cartRes.json();
        setCart(cartData);

        if (addrRes.ok) {
          const addrData: SavedAddress[] = await addrRes.json();
          setAddresses(addrData);
          if (addrData.length > 0) {
            setSelectedAddressId(addrData[0].id);
            setUseNewAddress(false);
          }
          if (addrData.length >= 2) {
            setSaveAddress(false);
          }
        }
      } catch {
        setError("Could not reach the API server to load your cart.");
      } finally {
        setLoading(false);
      }
    };
    fetchInitial();
  }, [router]);

  const updateQuantity = async (id: number, quantity: number) => {
    if (!token) return;
    setError(null);
    if (quantity <= 0) {
      await removeRow(id);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/cart/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail || "Failed to update item quantity.");
        return;
      }
      const updatedItem: CartItem = await res.json();
      setCart((prev) => prev.map((item) => (item.id === id ? updatedItem : item)));
      window.dispatchEvent(new Event("cart-updated"));
    } catch {
      setError("Network error while updating item quantity.");
    }
  };

  const removeRow = async (id: number) => {
    if (!token) return;
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/cart/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail || "Failed to remove item from cart.");
        return;
      }
      setCart((prev) => prev.filter((item) => item.id !== id));
      window.dispatchEvent(new Event("cart-updated"));
    } catch {
      setError("Network error while removing item.");
    }
  };

  const handleDeleteAddress = async (addrId: number) => {
    if (!token) return;
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/addresses/${addrId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail || "Failed to delete saved address.");
        return;
      }
      const next = addresses.filter((a) => a.id !== addrId);
      setAddresses(next);
      if (selectedAddressId === addrId) {
        setSelectedAddressId(next[0]?.id ?? null);
        if (next.length === 0) setUseNewAddress(true);
      }
    } catch {
      setError("Network error while deleting address.");
    }
  };

  const total = cart.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0
  );

  const handleCheckout = async () => {
    if (!token || isCheckingOut) return;
    setError(null);
    setNotice(null);

    let checkoutPayload: Record<string, unknown>;
    if (!useNewAddress && selectedAddressId !== null) {
      checkoutPayload = { address_id: selectedAddressId };
    } else {
      if (
        !recipientName.trim() ||
        phone.trim().length < 10 ||
        !addressLine1.trim() ||
        !city.trim() ||
        !stateName.trim() ||
        pincode.trim().length < 4
      ) {
        setError("Please fill in your full name, valid phone number (10+ digits), address, city, state, and pincode.");
        return;
      }
      checkoutPayload = {
        save_address: addresses.length < 2 && saveAddress,
        new_address: {
          label: label.trim() || "Home",
          recipient_name: recipientName.trim(),
          phone: phone.trim(),
          address_line1: addressLine1.trim(),
          address_line2: addressLine2.trim() || null,
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
        },
      };
    }

    const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!razorpayKeyId) {
      setError("Payment gateway is not configured (missing Razorpay key).");
      return;
    }
    if (!window.Razorpay) {
      setError("Razorpay checkout script is still loading. Please try again in a moment.");
      return;
    }

    setIsCheckingOut(true);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(checkoutPayload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail || "Checkout failed.");
        return;
      }
      const order: { total_amount: number; razorpay_order_id: string } = await res.json();

      // Refresh saved addresses if a new one was saved
      if (useNewAddress && addresses.length < 2 && saveAddress) {
        fetch(`${API_BASE_URL}/addresses`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data: SavedAddress[] | null) => {
            if (data) setAddresses(data);
          })
          .catch(() => null);
      }

      let paymentSucceeded = false;
      let paymentFailed = false;

      const reportPaymentAbort = async (outcome: "dismissed" | "failed") => {
        try {
          await fetch(`${API_BASE_URL}/orders/cancel`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              razorpay_order_id: order.razorpay_order_id,
              outcome,
            }),
          });
        } catch {
          // Non-fatal
        }
      };

      const options: RazorpayOptions = {
        key: razorpayKeyId,
        amount: Math.round(order.total_amount * 100),
        currency: "INR",
        name: "Balaji",
        description: "Imitation Jewellery Order",
        order_id: order.razorpay_order_id,
        handler: async (response: RazorpaySuccessResponse) => {
          paymentSucceeded = true;
          try {
            const verifyRes = await fetch(`${API_BASE_URL}/orders/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            if (verifyRes.ok) {
              setCart([]);
              window.dispatchEvent(new Event("cart-updated"));
              setNotice("Payment successful! Your order has been placed.");
            } else {
              const data = await verifyRes.json().catch(() => null);
              setError(
                data?.detail ||
                  "Payment verification failed. Please contact support if money was deducted."
              );
            }
          } catch {
            setError(
              "Network error while verifying payment. Please check your Orders page before retrying."
            );
          }
        },
        modal: {
          ondismiss: () => {
            if (paymentSucceeded || paymentFailed) return;
            void reportPaymentAbort("dismissed");
            setError(
              "Payment was not completed. No order was placed and your items are still in your cart."
            );
          },
        },
        theme: { color: "#4f46e5" },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        paymentFailed = true;
        void reportPaymentAbort("failed");
        const reason = resp?.error?.description;
        setError(
          reason
            ? `Payment failed (${reason}). No order was placed and your items are still in your cart.`
            : "Payment failed. No order was placed and your items are still in your cart."
        );
      });
      rzp.open();
    } catch {
      setError("Error initiating checkout.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xl text-slate-300">Loading cart...</div>;
  }

  return (
    <div className="mx-auto py-3 sm:py-6 max-w-4xl">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 bg-clip-text text-transparent bg-gradient-to-r from-amber-300 to-yellow-500">
        Your Cart
      </h1>

      {error && (
        <div className="mb-6 p-4 bg-red-900/40 border border-red-500/50 text-red-200 rounded-lg text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-6 p-4 bg-emerald-900/40 border border-emerald-500/50 text-emerald-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>{notice}</span>
          <Link
            href="/orders"
            className="text-sm font-semibold text-emerald-100 underline hover:text-white whitespace-nowrap"
          >
            View Orders & Download Invoice →
          </Link>
        </div>
      )}

      {cart.length === 0 ? (
        <div className="p-10 bg-slate-900 border border-slate-800 rounded-xl text-center">
          <p className="text-slate-400 text-lg mb-6">Your cart is empty.</p>
          <Link
            href="/products"
            className="inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Cart Items */}
          {cart.map((item) => {
            const stock = item.product.stock_quantity;
            const atStockLimit = typeof stock === "number" && item.quantity >= stock;
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-4 rounded-xl border border-slate-800 bg-slate-900 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  {item.product.image_url ? (
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                      className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-lg shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 bg-slate-800 rounded-lg flex items-center justify-center text-slate-500 text-xs shrink-0">
                      No Image
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base sm:text-xl font-semibold text-slate-100 break-words">{item.product.name}</h3>
                    <p className="text-amber-300 font-medium text-sm sm:text-base mt-0.5">
                      ₹{Number(item.product.price).toFixed(2)}
                    </p>
                    {typeof stock === "number" && (
                      <p className="text-xs text-slate-400 mt-1">
                        {stock <= 0 ? "Out of stock" : `${stock} available in stock`}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t border-slate-800 sm:border-0">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-9 h-9 rounded-full border border-slate-700 text-slate-200 flex items-center justify-center hover:bg-slate-800 transition-colors"
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>
                    <span className="w-7 text-center font-medium text-slate-100">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={atStockLimit}
                      className="w-9 h-9 rounded-full border border-slate-700 text-slate-200 flex items-center justify-center hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label="Increase quantity"
                      title={atStockLimit ? "Maximum available stock reached" : "Increase quantity"}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(item.id)}
                    className="text-red-400 hover:text-red-300 text-sm font-medium px-3 py-2 hover:bg-red-950/50 rounded-lg transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}

          {/* Delivery Address & Phone Section */}
          <section className="p-4 sm:p-6 bg-slate-900 rounded-xl border border-slate-800 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-slate-100">Delivery Address & Phone</h2>
              <span className="text-xs text-slate-400">
                {addresses.length}/2 saved addresses
              </span>
            </div>

            {addresses.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Select a saved address
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {addresses.map((addr) => {
                    const checked = !useNewAddress && selectedAddressId === addr.id;
                    return (
                      <div
                        key={addr.id}
                        className={`rounded-lg border p-4 transition-colors ${
                          checked
                            ? "border-indigo-500 bg-indigo-950/30"
                            : "border-slate-800 bg-slate-950/50"
                        }`}
                      >
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setSelectedAddressId(addr.id);
                              setUseNewAddress(false);
                            }}
                            className="mt-1 rounded border-slate-600 bg-slate-900 text-indigo-600"
                          />
                          <div className="text-sm flex-1 min-w-0">
                            <p className="font-semibold text-slate-100">
                              {addr.label || "Saved"} · {addr.recipient_name}
                            </p>
                            <p className="text-slate-400 text-xs mt-0.5">{addr.phone}</p>
                            <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                              {addr.address_line1}
                              {addr.address_line2 ? `, ${addr.address_line2}` : ""}, {addr.city},{" "}
                              {addr.state} - {addr.pincode}
                            </p>
                          </div>
                        </label>
                        <div className="mt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="text-xs text-red-400 hover:text-red-300"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useNewAddress}
                    onChange={(e) => setUseNewAddress(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-900 text-indigo-600"
                  />
                  Use a different address for this order
                </label>
              </div>
            )}

            {useNewAddress && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Address Label</label>
                  <input
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Home / Office"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Recipient Full Name *</label>
                  <input
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Full name"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Phone Number *</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Address Line 1 *</label>
                  <input
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="House / Flat no., Street, Locality"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Address Line 2 (optional)</label>
                  <input
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Landmark, Apartment"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">City *</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Hyderabad"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">State *</label>
                  <input
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Telangana"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Pincode *</label>
                  <input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="500001"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-end pb-2">
                  {addresses.length < 2 ? (
                    <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                        className="rounded border-slate-600 bg-slate-900 text-indigo-600"
                      />
                      Save this address for future orders (max 2)
                    </label>
                  ) : (
                    <p className="text-xs text-amber-300">
                      Max 2 saved addresses reached. Delete one above to save this address.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Checkout Notices */}
          <div className="space-y-3">
            <div className="p-4 rounded-xl border border-sky-500/40 bg-sky-950/30 text-sky-200 text-sm">
              <strong>Shipping Charges:</strong> Delivery charges may cost extra in addition to these purchase charges if you are ordering from a far distance, such as from another state outside <strong>Telangana</strong>.
            </div>
            <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-950/30 text-amber-200 text-sm">
              <strong>Important:</strong> No cancellation after purchase. Please carefully review your items, quantities, and delivery address before proceeding to payment.
            </div>
          </div>

          <div className="p-4 sm:p-6 bg-slate-900 rounded-xl border border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-2xl font-bold text-slate-100">
              Total: <span className="text-amber-300">₹{total.toFixed(2)}</span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              disabled={isCheckingOut}
              className="bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 px-8 py-4 rounded-full font-semibold text-lg shadow-lg hover:opacity-95 transition-all w-full md:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCheckingOut ? "Starting Checkout..." : "Checkout with Razorpay"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
