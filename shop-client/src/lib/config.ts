export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export const ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_ADMIN_EMAIL || "tobeyspideymail2002@gmail.com";

// Update these with your exact shop location & Google Maps share link before going live
export const STORE_LOCATION_LABEL =
  process.env.NEXT_PUBLIC_STORE_LOCATION_LABEL || "Store Location";

export const STORE_MAP_URL =
  process.env.NEXT_PUBLIC_STORE_MAP_URL ||
  "https://maps.app.goo.gl/mnAPuPHc8vTBvrsH9";

export const STORE_ADDRESS_DISPLAY =
  process.env.NEXT_PUBLIC_STORE_ADDRESS ||
  "[Replace with your exact shop address, City, Telangana, PIN Code]";
