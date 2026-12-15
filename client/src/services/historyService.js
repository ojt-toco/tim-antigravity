import axios from "axios";

const PROD_FALLBACK_API_URL = "https://toco-2-server.ojttracker.workers.dev/api";
const DEV_FALLBACK_API_URL = "http://localhost:3000/api";

function resolveApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_URL?.trim();
  const isBrowser = typeof window !== "undefined";
  const isLocalHost =
    isBrowser &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  if (envUrl) {
    const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(
      envUrl
    );
    if (!pointsToLocalhost || isLocalHost || import.meta.env.DEV) {
      return envUrl.replace(/\/+$/, "");
    }
  }

  if (import.meta.env.DEV || isLocalHost) {
    return DEV_FALLBACK_API_URL;
  }

  return PROD_FALLBACK_API_URL;
}

const API_BASE_URL = resolveApiBaseUrl();

function getBuyerUserId() {
  if (import.meta.env.VITE_USER_ID) {
    return import.meta.env.VITE_USER_ID;
  }
  try {
    const stored = localStorage.getItem("toco_user_id");
    if (stored && stored.trim()) return stored.trim();
  } catch {
    // Ignore storage errors
  }
  return "buyer-demo";
}

const historyApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

historyApi.interceptors.request.use((config) => {
  config.headers["x-user-id"] = getBuyerUserId();
  return config;
});

export function normalizeHistoryProduct(rawProduct) {
  if (!rawProduct || typeof rawProduct !== "object") {
    return null;
  }

  const id = rawProduct.id ?? rawProduct.product_id ?? rawProduct._id ?? null;
  const resolvedTitle =
    rawProduct.title || rawProduct.name || "Produk Tanpa Nama";
  const resolvedImage =
    rawProduct.image ||
    rawProduct.thumbnail ||
    (Array.isArray(rawProduct.images) ? rawProduct.images[0] : "") ||
    "";
  const numericPrice = Number(rawProduct.price);
  const resolvedPrice = Number.isFinite(numericPrice) ? numericPrice : 0;

  return {
    ...rawProduct,
    id,
    name: rawProduct.name || resolvedTitle,
    title: resolvedTitle,
    price: resolvedPrice,
    image: resolvedImage,
    thumbnail: rawProduct.thumbnail || resolvedImage,
    category: rawProduct.category || "",
  };
}

export async function recordProductActivity(
  rawProduct,
  activityType,
  quantity = 1
) {
  const normalized = normalizeHistoryProduct(rawProduct);
  if (!normalized || normalized.id === null || normalized.id === undefined) {
    throw new Error("Data produk tidak valid untuk dicatat ke riwayat.");
  }

  if (activityType !== "viewed" && activityType !== "purchased") {
    throw new Error("activityType harus 'viewed' atau 'purchased'.");
  }

  const parsedQty = Number.isInteger(Number(quantity))
    ? Math.max(1, Number(quantity))
    : 1;

  const { data } = await historyApi.post("/history", {
    product_id: String(normalized.id),
    product: normalized,
    activity_type: activityType,
    quantity: parsedQty,
  });

  return data?.data ?? data;
}

export async function getHistory(type) {
  const params = type ? { type } : {};
  const { data } = await historyApi.get("/history", { params });
  const items = Array.isArray(data) ? data : data?.data ?? [];

  return items.map((item) => ({
    ...item,
    product: normalizeHistoryProduct(item.product ?? item.product_snapshot) || {
      id: item.product_id,
      name: "Produk",
      title: "Produk",
      price: 0,
      image: "",
      thumbnail: "",
      category: "",
    },
  }));
}

export async function updateHistoryQuantity(id, quantity) {
  const { data } = await historyApi.patch(`/history/${encodeURIComponent(id)}`, {
    quantity,
  });
  return data?.data ?? data;
}

export async function deleteHistoryItem(id) {
  const { data } = await historyApi.delete(
    `/history/${encodeURIComponent(id)}`
  );
  return data;
}

export default historyApi;
