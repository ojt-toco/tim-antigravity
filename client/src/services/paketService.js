import api from "./api";

export const susunPaket = async (budget, category) => {
  const { data } = await api.post("/paket", { budget, category });
  return data;
};