const PRICE_HISTORY_KEY = "tocoshop_price_history_v1";

// Simulasi penurunan harga bawaan untuk beberapa ID produk dari FakeStore API
// agar fitur Price Drop Alert langsung terlihat saat pertama kali dibuka.
const SIMULATED_DISCOUNTS = {
  1: 0.2, // -20%
  3: 0.25, // -25%
  7: 0.15, // -15%
  12: 0.3, // -30%
  15: 0.18, // -18%
};

function roundPrice(value) {
  return Math.round(value * 100) / 100;
}

function readPriceHistory() {
  try {
    const raw = localStorage.getItem(PRICE_HISTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writePriceHistory(history) {
  try {
    localStorage.setItem(PRICE_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

function applyPriceDropLogic(product, history) {
  if (!product || typeof product.price !== "number") {
    return product;
  }

  const key = String(product.id);
  const apiPrice = roundPrice(product.price);
  const previousEntry = history[key];

  // Cek apakah ada penurunan harga nyata dari API dibanding harga tersimpan
  if (previousEntry && typeof previousEntry.lastApiPrice === "number") {
    if (apiPrice < previousEntry.lastApiPrice) {
      const originalPrice = roundPrice(
        Math.max(previousEntry.highestPrice || previousEntry.lastApiPrice, previousEntry.lastApiPrice)
      );
      const dropAmount = roundPrice(originalPrice - apiPrice);
      const dropPercent = Math.max(1, Math.round((dropAmount / originalPrice) * 100));

      history[key] = {
        lastApiPrice: apiPrice,
        highestPrice: originalPrice,
        updatedAt: Date.now(),
      };

      return {
        ...product,
        price: apiPrice,
        originalPrice,
        priceDropPercent: dropPercent,
        priceDropAmount: dropAmount,
        hasPriceDrop: true,
      };
    }
  }

  // Simpan/perbarui riwayat harga API
  const highestPrice = previousEntry?.highestPrice
    ? Math.max(previousEntry.highestPrice, apiPrice)
    : apiPrice;

  history[key] = {
    lastApiPrice: apiPrice,
    highestPrice,
    updatedAt: Date.now(),
  };

  // Terapkan simulasi penurunan harga untuk produk tertentu
  const simulatedRate = SIMULATED_DISCOUNTS[product.id];
  if (simulatedRate && simulatedRate > 0 && simulatedRate < 1) {
    const originalPrice = apiPrice;
    const discountedPrice = roundPrice(originalPrice * (1 - simulatedRate));
    const dropAmount = roundPrice(originalPrice - discountedPrice);
    const dropPercent = Math.round(simulatedRate * 100);

    return {
      ...product,
      price: discountedPrice,
      originalPrice,
      priceDropPercent: dropPercent,
      priceDropAmount: dropAmount,
      hasPriceDrop: true,
    };
  }

  return {
    ...product,
    price: apiPrice,
    originalPrice: null,
    priceDropPercent: 0,
    priceDropAmount: 0,
    hasPriceDrop: false,
  };
}

export function enrichProductsWithPriceDrops(products) {
  if (!Array.isArray(products)) return [];
  const history = readPriceHistory();
  const enriched = products.map((product) => applyPriceDropLogic(product, history));
  writePriceHistory(history);
  return enriched;
}

export function enrichProductWithPriceDrop(product) {
  if (!product) return product;
  const history = readPriceHistory();
  const enriched = applyPriceDropLogic(product, history);
  writePriceHistory(history);
  return enriched;
}

export function sortPriceDropsFirst(products) {
  if (!Array.isArray(products)) return [];
  return [...products].sort((a, b) => {
    if (a.hasPriceDrop && !b.hasPriceDrop) return -1;
    if (!a.hasPriceDrop && b.hasPriceDrop) return 1;
    if (a.hasPriceDrop && b.hasPriceDrop) {
      return (b.priceDropPercent || 0) - (a.priceDropPercent || 0);
    }
    return 0;
  });
}
