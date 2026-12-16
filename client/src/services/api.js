import axios from "axios";

const PROD_FALLBACK_API_URL = "https://toco-2-server.ojttracker.workers.dev/api";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL?.trim() || PROD_FALLBACK_API_URL
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

export const getProducts = async () => {
  const { data } = await api.get("/products");
  return data;
};

export const getProductById = async (id) => {
  const { data } = await api.get(`/products/${id}`);
  return data;
};

export const getCategories = async () => {
  const { data } = await api.get("/products/categories");
  return data;
};

export default api;
