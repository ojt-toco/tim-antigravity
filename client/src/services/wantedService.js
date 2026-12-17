import axios from "axios";
import { resolveApiBaseUrl } from "./apiBase";
import { getStoredAccessToken } from "./authService";

const API_BASE_URL = resolveApiBaseUrl();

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
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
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

export async function getMyWantedPosts() {
  const { data } = await wantedApi.get("/wanted-posts/mine");
  return Array.isArray(data) ? data : data?.data ?? [];
}

export async function getMyWantedOffers() {
  const { data } = await wantedApi.get("/wanted-offers/mine");
  return Array.isArray(data) ? data : data?.data ?? [];
}

export async function getWantedPostById(id) {
  const { data } = await wantedApi.get(
    `/wanted-posts/${encodeURIComponent(id)}`
  );
  return data?.data ?? data;
}

export async function createWantedPost(payload) {
  const { data } = await wantedApi.post("/wanted-posts", payload);
  return data?.data ?? data;
}

export async function createWantedOffer(postId, payload) {
  const { data } = await wantedApi.post(
    `/wanted-posts/${encodeURIComponent(postId)}/offers`,
    payload
  );
  return data?.data ?? data;
}

export async function acceptWantedOffer(postId, offerId) {
  const { data } = await wantedApi.patch(
    `/wanted-posts/${encodeURIComponent(postId)}/offers/${encodeURIComponent(offerId)}/accept`
  );
  return data?.data ?? data;
}

export async function deleteWantedPost(id) {
  const { data } = await wantedApi.delete(
    `/wanted-posts/${encodeURIComponent(id)}`
  );
  return data?.data ?? data;
}

export default wantedApi;
