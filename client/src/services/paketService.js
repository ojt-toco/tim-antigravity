import api from "./api";

export const susunPaket = async (budget, category) => {
  const { data } = await api.post("/paket", { budget, category });
  return data;
};

export const susunPaketAI = async (teks) => {
  const { data } = await api.post("/paket/ai", { teks }, { timeout: 30000 });
  return data;
};