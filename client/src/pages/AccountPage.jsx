import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBullhorn,
  FaCheckCircle,
  FaCommentDots,
  FaEnvelope,
  FaMapMarkerAlt,
  FaShoppingBag,
  FaSignOutAlt,
  FaStore,
  FaTag,
  FaUser,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  formatRupiah,
  getMyWantedOffers,
  getMyWantedPosts,
} from "../services/wantedService";

const OFFER_STATUS_BADGE = {
  pending: {
    label: "Menunggu",
    className: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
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

export default function AccountPage() {
  const {
    user,
    loading: authLoading,
    isAuthenticated,
    logout,
    upgradeToSeller,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("posts");
  const [myPosts, setMyPosts] = useState([]);
  const [myOffers, setMyOffers] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState("");

  const [showUpgradeForm, setShowUpgradeForm] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeForm, setUpgradeForm] = useState({
    shop_name: "",
    shop_city: "",
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login?redirect=/akun", { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    async function loadAccountData() {
      setLoadingData(true);
      setDataError("");
      try {
        const [postsData, offersData] = await Promise.all([
          getMyWantedPosts(),
          getMyWantedOffers(),
        ]);
        if (!active) return;
        setMyPosts(postsData);
        setMyOffers(offersData);
      } catch (err) {
        if (!active) return;
        console.error("Gagal memuat aktivitas akun:", err);
        setDataError(
          err?.response?.data?.error ||
            "Gagal memuat daftar permintaan dan tawaran Anda."
        );
      } finally {
        if (active) setLoadingData(false);
      }
    }

    loadAccountData();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleUpgradeSeller = async (e) => {
    e.preventDefault();
    if (upgrading) return;

    const shop_name = upgradeForm.shop_name.trim();
    const shop_city = upgradeForm.shop_city.trim();
    if (!shop_name || !shop_city) {
      showToast("Nama Toko dan Kota wajib diisi.", "error");
      return;
    }

    setUpgrading(true);
    try {
      await upgradeToSeller({ shop_name, shop_city });
      setShowUpgradeForm(false);
      showToast(
        "Selamat! Mode Penjual (Seller) berhasil diaktifkan.",
        "success"
      );
    } catch (err) {
      showToast(
        err?.response?.data?.error || "Gagal mengaktifkan mode penjual.",
        "error"
      );
    } finally {
      setUpgrading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Anda telah keluar dari akun.", "info");
    navigate("/papan-dicari");
  };

  if (authLoading || (!isAuthenticated && !user)) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-48 animate-pulse rounded-2xl border border-zinc-200 bg-white p-6" />
      </main>
    );
  }

  const isSeller = user?.role === "seller";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Profile Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-zinc-900 text-xl font-bold text-white">
              {(user.full_name || "U").charAt(0).toUpperCase()}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-zinc-900 sm:text-2xl">
                  {user.full_name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold ${
                    isSeller
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                      : "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200"
                  }`}
                >
                  {isSeller ? (
                    <FaStore className="text-[10px]" />
                  ) : (
                    <FaShoppingBag className="text-[10px]" />
                  )}
                  {isSeller ? "Seller" : "Buyer"}
                </span>
              </div>

              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-zinc-500">
                <FaEnvelope className="text-xs" />
                <span>{user.email}</span>
              </p>

              {isSeller && (
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-zinc-700">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-900">
                    <FaStore className="text-indigo-600" />
                    {user.shop_name}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1 font-medium text-zinc-700">
                    <FaMapMarkerAlt className="text-zinc-500" />
                    {user.shop_city}
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
          >
            <FaSignOutAlt />
            <span>Keluar</span>
          </button>
        </div>

        {/* Upgrade Buyer -> Seller */}
        {!isSeller && (
          <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-indigo-950">
                  Ingin Menawarkan Barang di Papan Dicari?
                </h2>
                <p className="mt-1 text-xs text-indigo-800/80">
                  Aktifkan mode penjual dengan mengisi nama toko dan kota agar Anda dapat mengajukan penawaran ke permintaan pembeli.
                </p>
              </div>
              {!showUpgradeForm && (
                <button
                  type="button"
                  onClick={() => setShowUpgradeForm(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  <FaStore />
                  <span>Aktifkan Mode Penjual</span>
                </button>
              )}
            </div>

            {showUpgradeForm && (
              <form
                onSubmit={handleUpgradeSeller}
                className="mt-4 grid gap-3 border-t border-indigo-200/70 pt-4 sm:grid-cols-3"
              >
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
                  placeholder="Nama Toko (mis. Gadget Nusantara)"
                  className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-600"
                />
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
                  placeholder="Kota (mis. Jakarta Selatan)"
                  className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-600"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={upgrading}
                    className="flex-1 cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {upgrading ? "Menyimpan..." : "Simpan & Aktifkan"}
                  </button>
                  <button
                    type="button"
                    disabled={upgrading}
                    onClick={() => setShowUpgradeForm(false)}
                    className="cursor-pointer rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {/* Tabs */}
      <section className="mt-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab("posts")}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === "posts"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <FaBullhorn className="text-xs" />
              <span>Permintaan Saya ({myPosts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("offers")}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === "offers"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <FaCommentDots className="text-xs" />
              <span>Tawaran Saya ({myOffers.length})</span>
            </button>
          </div>

          <Link
            to="/papan-dicari"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <span>Lihat Papan Dicari</span>
            <FaArrowRight className="text-[10px]" />
          </Link>
        </div>

        {dataError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {dataError}
          </div>
        )}

        {loadingData ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-zinc-200 bg-white p-5"
              />
            ))}
          </div>
        ) : activeTab === "posts" ? (
          myPosts.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center">
              <FaBullhorn className="mx-auto text-2xl text-zinc-400" />
              <p className="mt-3 text-sm font-semibold text-zinc-800">
                Belum ada permintaan barang dicari
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Pasang barang yang sedang kamu cari di Papan Dicari untuk mendapat penawaran dari penjual.
              </p>
              <Link
                to="/papan-dicari"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                <span>Buka Papan Dicari</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {myPosts.map((post) => {
                const isOpen = post.status === "open";
                return (
                  <Link
                    key={post.id}
                    to={`/papan-dicari/${post.id}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-zinc-700">
                          <FaTag className="text-[9px]" />
                          {post.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isOpen
                              ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                              : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          }`}
                        >
                          {isOpen ? "Masih Dicari" : "Terpenuhi"}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {formatDate(post.created_at)}
                        </span>
                      </div>

                      <h3 className="mt-2 truncate text-base font-bold text-zinc-900">
                        {post.title}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                        <span>Bujet: {formatRupiah(post.max_budget)}</span>
                        <span>•</span>
                        <span>{post.location}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                        <FaCommentDots />
                        {post.offer_count ?? 0} tawaran
                      </span>
                      <FaArrowRight className="text-xs text-zinc-400" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )
        ) : myOffers.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center">
            <FaStore className="mx-auto text-2xl text-zinc-400" />
            <p className="mt-3 text-sm font-semibold text-zinc-800">
              Belum ada tawaran yang dikirim
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {isSeller
                ? "Kunjungi Papan Dicari dan tawarkan barang yang sesuai dengan permintaan pembeli."
                : "Aktifkan Mode Penjual terlebih dahulu untuk mengirim penawaran di Papan Dicari."}
            </p>
            <Link
              to="/papan-dicari"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <span>Jelajahi Papan Dicari</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myOffers.map((offer) => {
              const badge =
                OFFER_STATUS_BADGE[offer.status] || OFFER_STATUS_BADGE.pending;
              const parentPost = offer.wanted_post;
              return (
                <Link
                  key={offer.id}
                  to={`/papan-dicari/${offer.wanted_post_id}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                      >
                        {offer.status === "accepted" && (
                          <FaCheckCircle className="text-[10px]" />
                        )}
                        {badge.label}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {formatDate(offer.created_at)}
                      </span>
                    </div>

                    <h3 className="mt-2 truncate text-base font-bold text-zinc-900">
                      {parentPost?.title || "Postingan Papan Dicari"}
                    </h3>

                    <p className="mt-1 line-clamp-1 text-xs text-zinc-500">
                      {offer.message}
                    </p>

                    {parentPost?.author_name && (
                      <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-zinc-400">
                        <FaUser className="text-[9px]" />
                        Pembeli: {parentPost.author_name}
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <span className="block text-[11px] text-zinc-500">
                      Penawaran Anda
                    </span>
                    <span className="text-base font-bold text-indigo-700">
                      {formatRupiah(offer.offered_price)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
