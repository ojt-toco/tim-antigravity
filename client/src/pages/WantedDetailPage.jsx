import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaBoxOpen,
  FaCheck,
  FaClock,
  FaLock,
  FaMapMarkerAlt,
  FaStore,
  FaTag,
  FaTimes,
  FaTrash,
  FaUser,
} from "react-icons/fa";
import ConfirmModal from "../components/ConfirmModal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getProducts } from "../services/api";
import {
  acceptWantedOffer,
  createWantedOffer,
  deleteWantedPost,
  formatRupiah,
  getWantedPostById,
  parseBudgetNumber,
} from "../services/wantedService";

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

const OFFER_STATUS_BADGE = {
  pending: {
    label: "Menunggu",
    className: "bg-slate-100 text-slate-700",
  },
  accepted: {
    label: "Diterima",
    className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  },
  rejected: {
    label: "Ditolak",
    className: "bg-red-50 text-red-600 ring-1 ring-red-200",
  },
};

export default function WantedDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, upgradeToSeller } = useAuth();
  const { showToast } = useToast();

  const [post, setPost] = useState(null);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [acceptingOfferId, setAcceptingOfferId] = useState(null);
  const [confirmAcceptOffer, setConfirmAcceptOffer] = useState(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);

  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradingSeller, setUpgradingSeller] = useState(false);
  const [upgradeForm, setUpgradeForm] = useState({
    shop_name: "",
    shop_city: "",
  });

  const [offerForm, setOfferForm] = useState({
    offered_price: "",
    message: "",
    product_id: "",
  });

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      setLoading(true);
      setError("");
      try {
        const data = await getWantedPostById(id);
        if (!active) return;
        setPost(data);
      } catch (err) {
        if (!active) return;
        console.error("Gagal memuat detail papan dicari:", err);
        setError(
          err?.response?.data?.error ||
            "Postingan barang dicari tidak ditemukan atau gagal dimuat."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const list = await getProducts();
        if (!active || !Array.isArray(list)) return;
        setCatalogProducts(list);
      } catch {
        // Katalog produk bersifat opsional
      }
    }
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const catalogMap = useMemo(() => {
    const map = {};
    for (const item of catalogProducts) {
      map[String(item.id)] = item;
    }
    return map;
  }, [catalogProducts]);

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    if (!post || submittingOffer) return;

    const offeredPrice = parseBudgetNumber(offerForm.offered_price);
    const message = offerForm.message.trim();

    if (!Number.isFinite(offeredPrice) || offeredPrice <= 0 || !message) {
      setActionError(
        "Masukkan harga penawaran (> 0) dan catatan kondisi barang."
      );
      return;
    }

    setSubmittingOffer(true);
    setActionError("");
    try {
      const createdOffer = await createWantedOffer(post.id, {
        offered_price: offeredPrice,
        message,
        product_id: offerForm.product_id || null,
      });

      setPost((prev) =>
        prev
          ? {
              ...prev,
              offer_count: (prev.offer_count ?? prev.offers?.length ?? 0) + 1,
              offers: [createdOffer, ...(prev.offers || [])],
            }
          : prev
      );
      setOfferForm({ offered_price: "", message: "", product_id: "" });
      showToast("Penawaranmu berhasil dikirim ke pembuat permintaan.", "success");
    } catch (err) {
      console.error("Gagal mengirim tawaran:", err);
      const msg =
        err?.response?.data?.error || "Gagal mengirim penawaran barang.";
      setActionError(msg);
      showToast(msg, "error");
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleConfirmAcceptOffer = async () => {
    if (!post || !confirmAcceptOffer || acceptingOfferId !== null) return;
    const offerId = confirmAcceptOffer.id;

    setAcceptingOfferId(offerId);
    setActionError("");
    try {
      const updated = await acceptWantedOffer(post.id, offerId);
      setPost(updated);
      setConfirmAcceptOffer(null);
      showToast(
        "Tawaran berhasil diterima! Status permintaan kini Terpenuhi.",
        "success"
      );
    } catch (err) {
      console.error("Gagal menerima tawaran:", err);
      const msg = err?.response?.data?.error || "Gagal menerima tawaran ini.";
      setActionError(msg);
      showToast(msg, "error");
    } finally {
      setAcceptingOfferId(null);
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!post || deletingPost) return;

    setDeletingPost(true);
    setActionError("");
    try {
      await deleteWantedPost(post.id);
      setConfirmDeleteOpen(false);
      showToast(`Postingan "${post.title}" berhasil dihapus.`, "success");
      navigate("/papan-dicari");
    } catch (err) {
      console.error("Gagal menghapus postingan:", err);
      const msg =
        err?.response?.data?.error || "Gagal menghapus postingan ini.";
      setActionError(msg);
      showToast(msg, "error");
      setDeletingPost(false);
    }
  };

  const handleUpgradeSubmit = async (e) => {
    e.preventDefault();
    if (upgradingSeller) return;
    const shop_name = upgradeForm.shop_name.trim();
    const shop_city = upgradeForm.shop_city.trim();

    if (!shop_name || !shop_city) {
      showToast("Nama Toko dan Kota wajib diisi.", "error");
      return;
    }

    setUpgradingSeller(true);
    try {
      await upgradeToSeller({ shop_name, shop_city });
      setIsUpgradeModalOpen(false);
      showToast(
        "Mode Seller aktif! Anda sekarang dapat mengirim penawaran.",
        "success"
      );
    } catch (err) {
      showToast(
        err?.response?.data?.error || "Gagal mengaktifkan mode penjual.",
        "error"
      );
    } finally {
      setUpgradingSeller(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
      </main>
    );
  }

  if (error || !post) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
          <p className="font-medium">{error || "Postingan tidak ditemukan."}</p>
          <Link
            to="/papan-dicari"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <FaArrowLeft className="text-xs" />
            <span>Kembali ke Papan Dicari</span>
          </Link>
        </div>
      </main>
    );
  }

  const isOwner =
    isAuthenticated &&
    ((post.buyer_id && String(post.buyer_id) === String(user?.id)) ||
      (post.user_id && String(post.user_id) === String(user?.id)));
  const isSeller = isAuthenticated && user?.role === "seller";
  const isOpen = post.status === "open";
  const offers = post.offers || [];
  const redirectPath = encodeURIComponent(`/papan-dicari/${post.id}`);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/papan-dicari"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <FaArrowLeft className="text-xs" />
          <span>Kembali ke Papan Dicari</span>
        </Link>
      </div>

      {actionError && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Detail Postingan */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
              <FaTag className="text-[10px] text-slate-500" />
              {post.category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isOpen
                  ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              }`}
            >
              {isOpen ? "Masih Dicari" : "Terpenuhi"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <FaClock className="text-[11px]" />
              {formatDateTime(post.created_at)}
            </span>
            {isOwner && (
              <button
                type="button"
                disabled={deletingPost}
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FaTrash className="text-[11px]" />
                <span>{deletingPost ? "Menghapus..." : "Hapus Postingan"}</span>
              </button>
            )}
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{post.title}</h1>

        {post.description ? (
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {post.description}
          </p>
        ) : (
          <p className="mt-3 text-sm italic text-slate-400">
            Tidak ada catatan deskripsi tambahan.
          </p>
        )}

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div className="rounded-xl bg-indigo-50/70 p-4">
            <span className="block text-xs font-medium text-indigo-700">
              Bujet Maksimal
            </span>
            <span className="mt-1 block text-xl font-bold text-indigo-900">
              {formatRupiah(post.max_budget)}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <span className="block text-xs font-medium text-slate-500">
              Lokasi Pembeli
            </span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <FaMapMarkerAlt className="text-indigo-600" />
              {post.location}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <span className="block text-xs font-medium text-slate-500">
              Dipasang Oleh
            </span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <FaUser className="text-indigo-600" />
              {post.author_name || "Pembeli"}
              {isOwner && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  Milikmu
                </span>
              )}
            </span>
          </div>
        </div>
      </section>

      {/* Panel Aksi Dinamis (hanya saat status open) */}
      {isOpen && (
        <>
          {/* 1. Guest (belum login) */}
          {!isAuthenticated && (
            <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600">
                    <FaLock />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-zinc-900">
                      Punya Barang yang Dicari?
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Form penawaran dikunci untuk tamu. Masuk dengan akun Seller untuk mengirim penawaran harga dan stok toko Anda.
                    </p>
                  </div>
                </div>

                <Link
                  to={`/login?redirect=${redirectPath}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                >
                  <FaStore />
                  <span>Login sebagai Seller untuk membalas</span>
                </Link>
              </div>
            </section>
          )}

          {/* 2. Login sebagai Buyer (bukan pemilik) */}
          {isAuthenticated && !isOwner && !isSeller && (
            <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-amber-950">
                    Penawaran Khusus Akun Seller
                  </h2>
                  <p className="mt-1 text-xs text-amber-900/80">
                    Akun Anda saat ini berperan sebagai <strong>Buyer</strong>. Aktifkan Mode Penjual dengan menambahkan Nama Toko & Kota untuk membalas permintaan ini.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <FaStore />
                    <span>Aktifkan Mode Penjual</span>
                  </button>
                  <Link
                    to="/akun"
                    className="rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100/60"
                  >
                    Ke Halaman Akun
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* 3. Pemilik Postingan */}
          {isOwner && (
            <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-medium text-indigo-800">
              Ini adalah permintaan yang kamu pasang. Pilih salah satu tawaran penjual di bawah dengan tombol{" "}
              <strong>Terima Tawaran</strong> jika sudah cocok.
            </div>
          )}

          {/* 4. Seller (bukan pemilik) */}
          {isSeller && !isOwner && (
            <section className="mt-6 rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900">
                Tawarkan Barang
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Punya barang yang dicari di atas? Kirim harga penawaran dan detail kondisi barang dari toko Anda.
              </p>

              <form onSubmit={handleSubmitOffer} className="mt-4 space-y-4">
                {/* Identitas Toko Terkunci dari Akun Login */}
                <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Nama Toko (Otomatis dari Akun)
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={user.shop_name || "-"}
                      className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Kota Toko (Otomatis dari Akun)
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={user.shop_city || "-"}
                      className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Harga Penawaran (Rp) *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={offerForm.offered_price}
                      onChange={(e) =>
                        setOfferForm((prev) => ({
                          ...prev,
                          offered_price: e.target.value,
                        }))
                      }
                      placeholder="Contoh: 7.900.000 atau 7900000"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Tautkan Produk Katalog (Opsional)
                    </label>
                    <select
                      value={offerForm.product_id}
                      onChange={(e) =>
                        setOfferForm((prev) => ({
                          ...prev,
                          product_id: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
                    >
                      <option value="">-- Tanpa tautan produk katalog --</option>
                      {catalogProducts.map((item) => (
                        <option key={item.id} value={String(item.id)}>
                          #{item.id} - {item.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Deskripsi / Catatan Kondisi Barang *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={offerForm.message}
                    onChange={(e) =>
                      setOfferForm((prev) => ({
                        ...prev,
                        message: e.target.value,
                      }))
                    }
                    placeholder="Jelaskan kondisi barang (baru/bekas mulus), kelengkapan dus/garansi, dan ketersediaan stok..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingOffer}
                    className="cursor-pointer rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submittingOffer ? "Mengirim..." : "Kirim Penawaran"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </>
      )}

      {/* Daftar Penawaran Masuk */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Penawaran Masuk ({offers.length})
          </h2>
        </div>

        {offers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-lg text-slate-500">
              <FaBoxOpen />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Belum ada penawaran masuk
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Penawaran dari penjual akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {offers.map((offer) => {
              const badge =
                OFFER_STATUS_BADGE[offer.status] || OFFER_STATUS_BADGE.pending;
              const linkedCatalog = offer.product_id
                ? catalogMap[String(offer.product_id)]
                : null;
              const isAcceptingThis = acceptingOfferId === offer.id;
              const displayShop =
                offer.shop_name || offer.seller_name || "Penjual";

              return (
                <div
                  key={offer.id}
                  className={`rounded-2xl border bg-white p-5 transition ${
                    offer.status === "accepted"
                      ? "border-emerald-300 ring-1 ring-emerald-200"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                          <FaStore className="text-xs text-indigo-600" />
                          {displayShop}
                        </span>
                        {offer.shop_city && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            <FaMapMarkerAlt className="text-[10px] text-slate-400" />
                            {offer.shop_city}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {offer.seller_name && offer.shop_name
                          ? `Oleh ${offer.seller_name} • `
                          : ""}
                        {formatDateTime(offer.created_at)}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="block text-[11px] font-medium text-slate-500">
                        Harga Penawaran
                      </span>
                      <span className="text-lg font-bold text-indigo-700">
                        {formatRupiah(offer.offered_price)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {offer.message}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                    <div>
                      {offer.product_id && (
                        <Link
                          to={`/product/${offer.product_id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                          <FaBoxOpen className="text-[11px]" />
                          <span>
                            {linkedCatalog
                              ? `Produk Katalog: ${linkedCatalog.title}`
                              : `Lihat Produk Katalog #${offer.product_id}`}
                          </span>
                        </Link>
                      )}
                    </div>

                    {isOwner && isOpen && offer.status === "pending" && (
                      <button
                        type="button"
                        disabled={acceptingOfferId !== null}
                        onClick={() => setConfirmAcceptOffer(offer)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FaCheck />
                        <span>
                          {isAcceptingThis ? "Memproses..." : "Terima Tawaran"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Aktifkan Mode Penjual */}
      {isUpgradeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-upgrade-seller-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="modal-upgrade-seller-title"
                className="text-lg font-bold text-zinc-900"
              >
                Aktifkan Mode Penjual
              </h2>
              <button
                type="button"
                disabled={upgradingSeller}
                onClick={() => setIsUpgradeModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <FaTimes />
              </button>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-zinc-600">
              Lengkapi nama toko dan kota agar Anda dapat langsung mengirim penawaran pada postingan ini.
            </p>

            <form onSubmit={handleUpgradeSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Nama Toko *
                </label>
                <input
                  type="text"
                  required
                  value={upgradeForm.shop_name}
                  onChange={(e) =>
                    setUpgradeForm((prev) => ({
                      ...prev,
                      shop_name: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Toko Elektronik Nusantara"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Kota *
                </label>
                <input
                  type="text"
                  required
                  value={upgradeForm.shop_city}
                  onChange={(e) =>
                    setUpgradeForm((prev) => ({
                      ...prev,
                      shop_city: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Surabaya"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  disabled={upgradingSeller}
                  onClick={() => setIsUpgradeModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={upgradingSeller}
                  className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {upgradingSeller ? "Menyimpan..." : "Aktifkan Sekarang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Terima Tawaran */}
      <ConfirmModal
        isOpen={Boolean(confirmAcceptOffer)}
        title="Terima Tawaran Penjual"
        message={`Terima penawaran sebesar ${formatRupiah(
          confirmAcceptOffer?.offered_price || 0
        )} dari ${
          confirmAcceptOffer?.shop_name ||
          confirmAcceptOffer?.seller_name ||
          "Penjual"
        }? Status permintaan akan berubah menjadi Terpenuhi dan tawaran lainnya akan otomatis ditolak.`}
        confirmLabel="Ya, Terima Tawaran"
        cancelLabel="Batal"
        variant="primary"
        loading={acceptingOfferId !== null}
        onConfirm={handleConfirmAcceptOffer}
        onCancel={() => setConfirmAcceptOffer(null)}
      />

      {/* Modal Konfirmasi Hapus Postingan */}
      <ConfirmModal
        isOpen={confirmDeleteOpen}
        title="Hapus Postingan"
        message={`Yakin ingin menghapus postingan "${post.title}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Postingan"
        cancelLabel="Batal"
        variant="danger"
        loading={deletingPost}
        onConfirm={handleConfirmDeletePost}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </main>
  );
}
