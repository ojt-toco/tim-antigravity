export const KURS_USD_IDR = 18000; 

export const formatRupiah = (usd) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(usd * KURS_USD_IDR);