export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

/**
 * Checks whether a Supabase user or JWT claims object carries the admin role
 * inside server-controlled `app_metadata` (cannot be modified by end users).
 */
export function isAdminUser(
  userOrClaims: { app_metadata?: Record<string, unknown> | null } | null | undefined
): boolean {
  const role = userOrClaims?.app_metadata?.role;
  return typeof role === "string" && role.trim().toLowerCase() === "admin";
}

// Store location & Google Maps share link
export const STORE_LOCATION_LABEL =
  process.env.NEXT_PUBLIC_STORE_LOCATION_LABEL || "Store Location";

export const STORE_MAP_URL =
  process.env.NEXT_PUBLIC_STORE_MAP_URL ||
  "https://maps.app.goo.gl/mnAPuPHc8vTBvrsH9";

export const STORE_ADDRESS_DISPLAY =
  process.env.NEXT_PUBLIC_STORE_ADDRESS ||
  "[Replace with your exact shop address, City, Telangana, PIN Code]";
