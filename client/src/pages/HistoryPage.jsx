import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatRupiah } from "../utils/currency";
import {
  FaCheckCircle,
  FaClock,
  FaRedo,
  FaShoppingBag,
  FaShoppingCart,
  FaTrash,
} from "react-icons/fa";
import { useCart } from "../context/CartContext";
import {
  deleteHistoryItem,
  getHistory,
  updateHistoryQuantity,
} from "../services/historyService";

const TABS = [
  {
    key: "viewed",
    label: "Terakhir dilihat",
    icon: FaClock,
  },
  {
    key: "purchased",
    label: "Beli lagi",
    icon: FaShoppingBag,
  },
];

function formatDateTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function HistoryPage() {
  const { addToCart } = useCart();
  const [activeTab, setActiveTab] = useState("viewed");
  const [itemsByTab, setItemsByTab] = useState({ viewed: [], purchased: [] });
  const [loadedTabs, setLoadedTabs] = useState({
    viewed: false,
    purchased: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const items = itemsByTab[activeTab] ?? [];

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setIsLoading(true);
      setError("");
      try {
        const data = await getHistory(activeTab);
        if (!active) return;
        setItemsByTab((prev) => ({ ...prev, [activeTab]: data }));
        setLoadedTabs((prev) => ({ ...prev, [activeTab]: true }));
      } catch (err) {
        if (!active) return;
        console.error("Gagal memuat riwayat:", err);
        const serverMsg = err?.response?.data?.error;
        setError(
          serverMsg ||
            "Gagal memuat data riwayat. Pastikan server aktif dan coba lagi."
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadHistory();
    return () => {
      active = false;
    };
  }, [activeTab, refreshTick]);

  const handleRefresh = () => {
    if (isLoading) return;
    setRefreshTick((t) => t + 1);
  };

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => {
      setNotification("");
    }, 3500);
    return () => clearTimeout(timer);
  }, [notification]);

  const handleQuantityChange = async (item, delta) => {
    const currentQty = Number.isInteger(item.quantity) ? item.quantity : 1;
    const nextQty = currentQty + delta;
    if (nextQty < 1 || isLoading) return;

    setIsLoading(true);
    setError("");
    try {
      const updated = await updateHistoryQuantity(item.id, nextQty);
      setItemsByTab((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].map((row) =>
          row.id === item.id
            ? {
                ...row,
                quantity: updated?.quantity ?? nextQty,
                updated_at: updated?.updated_at ?? new Date().toISOString(),
              }
            : row
        ),
      }));
    } catch (err) {
      console.error("Gagal memperbarui jumlah:", err);
      setError(
        err?.response?.data?.error || "Gagal memperbarui jumlah produk."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBuyAgain = (item) => {
    if (isLoading) return;
    const qty = Math.max(1, Number(item.quantity) || 1);
    const product = item.product;
    addToCart(product, qty);
    setNotification(
      `"${product.title}" (${qty}x) berhasil ditambahkan ke keranjang.`
    );
  };

  const handleDelete = async (item) => {
    if (isLoading) return;
    setIsLoading(true);
    setError("");
    try {
      await deleteHistoryItem(item.id);
      setItemsByTab((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].filter((row) => row.id !== item.id),
      }));
      setNotification(`"${item.product.title}" dihapus dari riwayat.`);
    } catch (err) {
      console.error("Gagal menghapus riwayat:", err);
      setError(err?.response?.data?.error || "Gagal menghapus item riwayat.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Riwayat Aktivitas Belanja
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lihat kembali produk yang pernah kamu buka atau beli ulang dengan satu klik.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FaRedo className={isLoading ? "animate-spin" : ""} />
          <span>Muat ulang</span>
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6 flex w-full rounded-lg border border-zinc-200 bg-white p-1 sm:inline-flex sm:w-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
                isActive
                  ? "bg-brand text-brand-ink"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Icon className="text-xs" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Notification Banner */}
      {notification && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-border bg-brand-soft px-4 py-3 text-sm text-brand-ink">
          <div className="flex items-center gap-2">
            <FaCheckCircle className="shrink-0 text-brand-link" />
            <span>{notification}</span>
          </div>
          <Link
            to="/cart"
            className="font-semibold text-brand-link underline hover:text-brand-ink"
          >
            Lihat keranjang →
          </Link>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            disabled={isLoading}
            onClick={handleRefresh}
            className="cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* Empty State */}
      {loadedTabs[activeTab] && items.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-left">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-lg text-zinc-700">
            {activeTab === "viewed" ? <FaClock /> : <FaShoppingBag />}
          </div>
          <h2 className="mt-4 text-lg font-bold text-zinc-900">
            {activeTab === "viewed"
              ? "Belum ada produk yang dilihat"
              : "Belum ada riwayat pembelian"}
          </h2>
          <p className="mt-2 max-w-md text-sm text-zinc-500">
            {activeTab === "viewed"
              ? "Produk yang kamu buka atau klik detailnya akan muncul di sini secara otomatis."
              : "Produk yang pernah kamu checkout akan tersimpan di sini agar mudah dibeli lagi."}
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            Jelajahi produk
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const product = item.product;
            const quantity = Math.max(1, Number(item.quantity) || 1);

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-lg border border-zinc-200 bg-white transition-colors hover:border-zinc-300"
              >
                <div>
                  <Link
                    to={`/product/${product.id}`}
                    className={`relative flex h-48 items-center justify-center bg-white p-5 ${
                      isLoading ? "pointer-events-none opacity-70" : ""
                    }`}
                  >
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.title}
                        className="max-h-36 w-auto object-contain"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-32 w-32 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                        Tidak ada gambar
                      </div>
                    )}
                    {product.category && (
                      <span className="absolute top-3 left-3 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
                        {product.category}
                      </span>
                    )}
                  </Link>

                  <div className="border-t border-slate-100 p-4">
                    <Link
                      to={`/product/${product.id}`}
                      className={isLoading ? "pointer-events-none" : ""}
                    >
                      <h3 className="line-clamp-2 text-sm font-semibold text-slate-800 hover:text-brand-link">
                        {product.title}
                      </h3>
                    </Link>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-lg font-bold text-slate-900">
                        {formatRupiah(Number(product.price || 0))}
                      </span>
                      {item.updated_at && (
                        <span className="text-xs text-slate-400">
                          {formatDateTime(item.updated_at)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 bg-slate-50/50 p-4">
                  {activeTab === "purchased" ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-600">
                          Jumlah beli lagi
                        </span>
                        <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                          <button
                            type="button"
                            disabled={isLoading || quantity <= 1}
                            onClick={() => handleQuantityChange(item, -1)}
                            aria-label="Kurangi jumlah"
                            className="cursor-pointer px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            -
                          </button>
                          <span className="min-w-9 text-center text-sm font-semibold text-slate-900">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => handleQuantityChange(item, 1)}
                            aria-label="Tambah jumlah"
                            className="cursor-pointer px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleBuyAgain(item)}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <FaShoppingCart />
                          <span>Beli Lagi</span>
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleDelete(item)}
                          title="Hapus dari riwayat"
                          className="flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <FaTrash />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => {
                          addToCart(product, 1);
                          setNotification(
                            `"${product.title}" ditambahkan ke keranjang.`
                          );
                        }}
                        className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FaShoppingCart />
                        <span>+ Keranjang</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleDelete(item)}
                        title="Hapus dari riwayat"
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FaTrash />
                        <span>Hapus</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
