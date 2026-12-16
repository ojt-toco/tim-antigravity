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

export const GUEST_PRESETS = [
  { id: "buyer-demo", name: "Pembeli Demo" },
  { id: "seller-demo", name: "Toko Penjual Demo" },
];

export function getCurrentUser() {
  if (import.meta.env.VITE_USER_ID) {
    return {
      id: String(import.meta.env.VITE_USER_ID),
      name: import.meta.env.VITE_USER_NAME || "Pembeli Toco",
      isGuest: false,
    };
  }

  try {
    for (const key of ["toco_user", "auth_user", "user"]) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const id = parsed?.id ?? parsed?.user_id;
      if (id) {
        return {
          id: String(id),
          name:
            parsed.name ||
            parsed.full_name ||
            parsed.username ||
            parsed.email ||
            "Pengguna Toco",
          isGuest: false,
        };
      }
    }

    const storedId = localStorage.getItem("toco_user_id");
    const storedName = localStorage.getItem("toco_user_name");
    if (storedId && storedId.trim()) {
      const matchedPreset = GUEST_PRESETS.find((p) => p.id === storedId.trim());
      return {
        id: storedId.trim(),
        name:
          (storedName && storedName.trim()) ||
          matchedPreset?.name ||
          "Guest Toco",
        isGuest: true,
      };
    }
  } catch {
    // Abaikan error storage
  }

  return {
    id: "buyer-demo",
    name: "Pembeli Demo",
    isGuest: true,
  };
}

export function setGuestIdentity({ id, name }) {
  try {
    if (id && id.trim()) {
      localStorage.setItem("toco_user_id", id.trim());
    }
    if (name && name.trim()) {
      localStorage.setItem("toco_user_name", name.trim());
    }
  } catch {
    // Abaikan error storage
  }
  return getCurrentUser();
}

export function parseBudgetNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : NaN;
  }
  if (typeof value !== "string") return NaN;
  const cleaned = value.replace(/[.,\s]/g, "").replace(/^rp/i, "");
  if (!/^\d+$/.test(cleaned)) return NaN;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : NaN;
}

export function formatRupiah(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "Rp0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

const wantedApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

wantedApi.interceptors.request.use((config) => {
  const currentUser = getCurrentUser();
  config.headers["x-user-id"] = currentUser.id;
  config.headers["x-user-name"] = currentUser.name;

  try {
    const token =
      localStorage.getItem("token") || localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Abaikan error storage
  }

  return config;
});

export async function getWantedPosts({ category, status, q } = {}) {
  const params = {};
  if (category && category !== "all") params.category = category;
  if (status && status !== "all") params.status = status;
  if (q && q.trim()) params.q = q.trim();

  const { data } = await wantedApi.get("/wanted-posts", { params });
  return Array.isArray(data) ? data : data?.data ?? [];
}

export async function getWantedPostById(id) {
  const { data } = await wantedApi.get(
    `/wanted-posts/${encodeURIComponent(id)}`
  );
  return data?.data ?? data;
}

export async function createWantedPost(payload) {
  const currentUser = getCurrentUser();
  const { data } = await wantedApi.post("/wanted-posts", {
    ...payload,
    user_id: currentUser.id,
    author_name: payload.author_name || currentUser.name,
  });
  return data?.data ?? data;
}

export async function createWantedOffer(postId, payload) {
  const currentUser = getCurrentUser();
  const { data } = await wantedApi.post(
    `/wanted-posts/${encodeURIComponent(postId)}/offers`,
    {
      ...payload,
      seller_id: currentUser.id,
      seller_name: payload.seller_name || currentUser.name,
    }
  );
  return data?.data ?? data;
}

export async function acceptWantedOffer(postId, offerId) {
  const { data } = await wantedApi.patch(
    `/wanted-posts/${encodeURIComponent(postId)}/accept-offer`,
    { offer_id: offerId }
  );
  return data?.data ?? data;
}

export async function deleteWantedPost(id, userId) {
  const activeUserId = userId || getCurrentUser().id;
  const { data } = await wantedApi.delete(
    `/wanted-posts/${encodeURIComponent(id)}`,
    {
      params: activeUserId ? { user_id: activeUserId } : undefined,
    }
  );
  return data?.data ?? data;
}

export default wantedApi;
