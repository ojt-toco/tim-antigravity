import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaBoxOpen,
  FaCheck,
  FaCheckCircle,
  FaClock,
  FaMapMarkerAlt,
  FaTag,
  FaTrash,
  FaUser,
} from "react-icons/fa";
import { getProducts } from "../services/api";
import {
  acceptWantedOffer,
  createWantedOffer,
  deleteWantedPost,
  formatRupiah,
  getCurrentUser,
  getWantedPostById,
  GUEST_PRESETS,
  parseBudgetNumber,
  setGuestIdentity,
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
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [post, setPost] = useState(null);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState("");
  const [actionError, setActionError] = useState("");
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [acceptingOfferId, setAcceptingOfferId] = useState(null);
  const [deletingPost, setDeletingPost] = useState(false);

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

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(""), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const catalogMap = useMemo(() => {
    const map = {};
    for (const item of catalogProducts) {
      map[String(item.id)] = item;
    }
    return map;
  }, [catalogProducts]);

  const handleSwitchPreset = (preset) => {
    const updated = setGuestIdentity(preset);
    setCurrentUser(updated);
    setActionError("");
  };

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
        seller_name: currentUser.name,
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
      setNotification("Penawaranmu berhasil dikirim ke pembuat permintaan.");
    } catch (err) {
      console.error("Gagal mengirim tawaran:", err);
      setActionError(
        err?.response?.data?.error || "Gagal mengirim penawaran barang."
      );
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleAcceptOffer = async (offerId) => {
    if (!post || acceptingOfferId !== null) return;
    setAcceptingOfferId(offerId);
    setActionError("");
    try {
      const updated = await acceptWantedOffer(post.id, offerId);
      setPost(updated);
      setNotification(
        "Tawaran berhasil diterima! Status permintaan kini Terpenuhi."
      );
    } catch (err) {
      console.error("Gagal menerima tawaran:", err);
      setActionError(
        err?.response?.data?.error || "Gagal menerima tawaran ini."
      );
    } finally {
      setAcceptingOfferId(null);
    }
  };

  const handleDeletePost = async () => {
    if (!post || deletingPost) return;
    const confirmed = window.confirm(
      `Yakin ingin menghapus postingan "${post.title}"?`
    );
    if (!confirmed) return;

    setDeletingPost(true);
    setActionError("");
    try {
      await deleteWantedPost(post.id, currentUser.id);
      navigate("/papan-dicari");
    } catch (err) {
      console.error("Gagal menghapus postingan:", err);
      setActionError(
        err?.response?.data?.error || "Gagal menghapus postingan ini."
      );
      setDeletingPost(false);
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

  const isOwner = String(currentUser.id) === String(post.user_id);
  const isOpen = post.status === "open";
  const offers = post.offers || [];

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

        {currentUser.isGuest && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs">
            <span className="text-slate-500">Peran uji:</span>
            {GUEST_PRESETS.map((preset) => {
              const active = currentUser.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSwitchPreset(preset)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {notification && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <FaCheckCircle className="shrink-0 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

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
                onClick={handleDeletePost}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FaTrash className="text-[11px]" />
                <span>{deletingPost ? "Menghapus..." : "Hapus"}</span>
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

      {/* Form Tawarkan Barang (hanya jika BUKAN pemilik dan status open) */}
      {!isOwner && isOpen && (
        <section className="mt-6 rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Tawarkan Barang</h2>
          <p className="mt-1 text-xs text-slate-500">
            Punya barang yang dicari di atas? Kirim harga penawaran dan detail kondisi barangmu sebagai{" "}
            <strong className="text-slate-700">{currentUser.name}</strong>.
          </p>

          <form onSubmit={handleSubmitOffer} className="mt-4 space-y-4">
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

      {isOwner && isOpen && (
        <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-medium text-indigo-800">
          Ini adalah permintaan yang kamu pasang. Pilih salah satu tawaran penjual di bawah dengan tombol{" "}
          <strong>Terima Tawaran</strong> jika sudah cocok.
        </div>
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
                          <FaUser className="text-xs text-indigo-600" />
                          {offer.seller_name || "Penjual"}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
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
                        onClick={() => handleAcceptOffer(offer.id)}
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
    </main>
  );
}
