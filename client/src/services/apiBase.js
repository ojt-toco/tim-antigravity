const PROD_FALLBACK_API_URL = "https://toco-2-server.ojttracker.workers.dev/api";
const DEV_FALLBACK_API_URL = "http://localhost:3000/api";

export function resolveApiBaseUrl() {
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
