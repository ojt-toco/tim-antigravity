import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaBullhorn,
  FaCheckCircle,
  FaCommentDots,
  FaMapMarkerAlt,
  FaPlus,
  FaSearch,
  FaTimes,
  FaTrash,
  FaUser,
} from "react-icons/fa";
import { getCategories } from "../services/api";
import {
  createWantedPost,
  deleteWantedPost,
  formatRupiah,
  getCurrentUser,
  getWantedPosts,
  GUEST_PRESETS,
  parseBudgetNumber,
  setGuestIdentity,
} from "../services/wantedService";

const STATUS_OPTIONS = [
  { key: "all", label: "Semua" },
  { key: "open", label: "Masih Dicari" },
  { key: "fulfilled", label: "Sudah Dapat" },
];

const FALLBACK_CATEGORIES = [
  "electronics",
  "jewelery",
  "men's clothing",
  "women's clothing",
  "Elektronik",
  "Fashion",
  "Hobi & Koleksi",
  "Lainnya",
];

function formatDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function PapanDicariPage() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    title: "",
    category: "",
    max_budget: "",
    location: "",
    description: "",
  });

  useEffect(() => {
    let active = true;
    async function fetchCats() {
      try {
        const apiCats = await getCategories();
        if (!active || !Array.isArray(apiCats)) return;
        const merged = Array.from(
          new Set([...apiCats, ...FALLBACK_CATEGORIES])
        );
        setCategories(merged);
      } catch {
        // Gunakan kategori fallback jika katalog eksternal gagal dimuat
      }
    }
    fetchCats();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadPosts() {
      setLoading(true);
      setError("");
      try {
        const data = await getWantedPosts({
          category: selectedCategory,
          status: selectedStatus,
          q: searchQuery,
        });
        if (!active) return;
        setPosts(data);
      } catch (err) {
        if (!active) return;
        console.error("Gagal memuat papan dicari:", err);
        setError(
          err?.response?.data?.error ||
            "Gagal memuat daftar permintaan barang. Pastikan server aktif."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(loadPosts, searchQuery ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedCategory, selectedStatus, searchQuery, refreshTick]);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(""), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const handleSwitchPreset = (preset) => {
    const updated = setGuestIdentity(preset);
    setCurrentUser(updated);
  };

  const handleOpenModal = () => {
    setFormError("");
    setForm({
      title: "",
      category: categories[0] || "Elektronik",
      max_budget: "",
      location: "",
      description: "",
    });
    setIsModalOpen(true);
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const title = form.title.trim();
    const category = form.category.trim();
    const location = form.location.trim();
    const maxBudget = parseBudgetNumber(form.max_budget);

    if (!title || !category || !location || !Number.isFinite(maxBudget) || maxBudget <= 0) {
      setFormError(
        "Lengkapi judul barang, kategori, bujet maksimal (> 0), dan lokasi."
      );
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      await createWantedPost({
        title,
        category,
        max_budget: maxBudget,
        location,
        description: form.description.trim(),
        author_name: currentUser.name,
      });
      setIsModalOpen(false);
      setNotification(`Permintaan "${title}" berhasil dipublikasikan.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      console.error("Gagal membuat permintaan:", err);
      setFormError(
        err?.response?.data?.error || "Gagal menyimpan info barang dicari."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (post) => {
    if (deletingPostId !== null) return;
    const confirmed = window.confirm(
      `Yakin ingin menghapus postingan "${post.title}"?`
    );
    if (!confirmed) return;

    setDeletingPostId(post.id);
    setError("");
    try {
      await deleteWantedPost(post.id, currentUser.id);
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
      setNotification(`Postingan "${post.title}" berhasil dihapus.`);
    } catch (err) {
      console.error("Gagal menghapus postingan:", err);
      setError(
        err?.response?.data?.error || "Gagal menghapus postingan barang dicari."
      );
    } finally {
      setDeletingPostId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm text-white">
              <FaBullhorn />
            </span>
            <h1 className="text-2xl font-bold text-slate-900">Papan Dicari</h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Pasang barang yang sedang kamu cari dan terima penawaran langsung dari penjual.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95"
        >
          <FaPlus className="text-xs" />
          <span>Pasang Info Dicari</span>
        </button>
      </div>

      {/* Fallback Identitas Guest (untuk kemudahan pengujian ketika belum login) */}
      {currentUser.isGuest && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <FaUser className="text-indigo-600" />
            <span>
              Mode Pengujian Tamu aktif sebagai{" "}
              <strong className="text-slate-900">{currentUser.name}</strong> (
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                {currentUser.id}
              </code>
              )
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Ganti peran:</span>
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
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <FaSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul barang yang dicari..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pr-4 pl-9 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter kategori"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 capitalize outline-none focus:border-indigo-500"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat} value={cat} className="capitalize">
                {cat}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {STATUS_OPTIONS.map((opt) => {
              const active = selectedStatus === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedStatus(opt.key)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 hover:bg-white hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Notification */}
      {notification && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <FaCheckCircle className="shrink-0 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex justify-between">
                <div className="h-5 w-24 rounded-full bg-slate-200" />
                <div className="h-5 w-20 rounded-full bg-slate-200" />
              </div>
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-4 w-1/2 rounded bg-slate-200" />
              <div className="mt-8 h-8 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-xl text-indigo-600">
            <FaBullhorn />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Belum Ada Info Barang Dicari
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Belum ada permintaan yang cocok dengan filter saat ini. Jadilah yang pertama memasang info barang dicari!
          </p>
          <button
            type="button"
            onClick={handleOpenModal}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <FaPlus className="text-xs" />
            <span>Pasang Info Dicari</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const isOpen = post.status === "open";
            const isOwner = String(post.user_id) === String(currentUser.id);
            const isDeleting = deletingPostId === post.id;

            return (
              <div
                key={post.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
              >
                <Link to={`/papan-dicari/${post.id}`} className="block flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                      {post.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isOpen
                          ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                          : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      }`}
                    >
                      {isOpen ? "Dicari" : "Terpenuhi"}
                    </span>
                  </div>

                  <h2 className="mt-3 line-clamp-2 text-base font-bold text-slate-900 transition-colors group-hover:text-indigo-600">
                    {post.title}
                  </h2>

                  {post.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {post.description}
                    </p>
                  )}

                  <div className="mt-4 rounded-xl bg-indigo-50/70 px-3.5 py-2.5">
                    <span className="block text-[11px] font-medium text-indigo-700">
                      Bujet Maksimal
                    </span>
                    <span className="text-lg font-bold text-indigo-900">
                      {formatRupiah(post.max_budget)}
                    </span>
                  </div>
                </Link>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FaMapMarkerAlt className="shrink-0 text-slate-400" />
                      <span className="truncate">{post.location}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                      <FaCommentDots className="text-indigo-600" />
                      {post.offer_count ?? 0} tawaran
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5 truncate text-slate-500">
                      <FaUser className="text-[10px]" />
                      {post.author_name || "Pembeli"}
                    </span>
                    <div className="flex items-center gap-2">
                      <span>{formatDate(post.created_at)}</span>
                      {isOwner && (
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeletePost(post)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <FaTrash className="text-[10px]" />
                          <span>{isDeleting ? "Menghapus..." : "Hapus"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Pasang Info Dicari */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-wanted-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="modal-wanted-title"
                className="text-lg font-bold text-slate-900"
              >
                Pasang Info Barang Dicari
              </h2>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <FaTimes />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama / Judul Barang Dicari *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Contoh: Kamera Mirrorless Sony A6400 Kit"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kategori *
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 capitalize outline-none focus:border-indigo-500"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat} className="capitalize">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Bujet Maksimal (Rp) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={form.max_budget}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        max_budget: e.target.value,
                      }))
                    }
                    placeholder="Contoh: 50.000 atau 8500000"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Lokasi *
                </label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, location: e.target.value }))
                  }
                  placeholder="Contoh: Bandung / Jakarta Selatan"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Spesifikasi & Catatan Tambahan
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Jelaskan kondisi yang diinginkan, kelengkapan, atau preferensi pengiriman..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Terbitkan Permintaan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
