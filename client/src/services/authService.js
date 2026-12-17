import axios from "axios";
import { resolveApiBaseUrl } from "./apiBase";

export const AUTH_STORAGE_KEY = "toco_auth_session";

const authApi = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 10000,
});

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.access_token) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getStoredAccessToken() {
  return getStoredSession()?.access_token || "";
}

export function saveStoredSession(sessionPayload) {
  try {
    if (!sessionPayload?.access_token) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return;
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionPayload));
  } catch {
    // Abaikan error storage
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Abaikan error storage
  }
}

export async function registerUser(payload) {
  const { data } = await authApi.post("/auth/register", payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await authApi.post("/auth/login", payload);
  return data?.data ?? data;
}

export async function refreshAuthSession(refreshToken) {
  const { data } = await authApi.post("/auth/refresh", {
    refresh_token: refreshToken,
  });
  return data?.data ?? data;
}

export async function logoutUser(token) {
  const { data } = await authApi.post(
    "/auth/logout",
    {},
    token
      ? {
          headers: { Authorization: `Bearer ${token}` },
        }
      : undefined
  );
  return data;
}

export async function fetchMe(token) {
  const activeToken = token || getStoredAccessToken();
  const { data } = await authApi.get("/auth/me", {
    headers: {
      Authorization: `Bearer ${activeToken}`,
    },
  });
  return data?.data ?? data;
}

export async function upgradeToSellerApi(payload, token) {
  const activeToken = token || getStoredAccessToken();
  const { data } = await authApi.patch("/auth/upgrade-seller", payload, {
    headers: {
      Authorization: `Bearer ${activeToken}`,
    },
  });
  return data?.data ?? data;
}
