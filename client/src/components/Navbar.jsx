import { Link, NavLink, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  FaBalanceScale,
  FaBullhorn,
  FaHistory,
  FaShoppingCart,
  FaSignInAlt,
  FaSignOutAlt,
  FaUserCircle,
  FaWallet,
} from "react-icons/fa";

export default function Navbar() {
  const { totalItems } = useCart();
  const { compareItems } = useCompare();
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }) =>
    `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-brand text-brand-ink font-semibold"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  const handleLogout = async () => {
    await logout();
    showToast("Berhasil keluar dari akun.", "info");
    navigate("/papan-dicari");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="inline-flex h-8 w-auto items-center justify-center whitespace-nowrap rounded-lg bg-brand px-2.5 text-sm font-bold tracking-tight text-zinc-900">
            Toco
          </span>
          <span className="hidden text-base font-bold tracking-tight text-zinc-900 md:inline">
            TOCO.ID
          </span>
        </Link>

        <nav className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
          <NavLink to="/" end className={navLinkClass}>
            <span>Produk</span>
          </NavLink>

          <NavLink to="/compare" className={navLinkClass}>
            <FaBalanceScale className="text-xs" />
            <span className="hidden sm:inline">Bandingkan</span>
            {compareItems.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white tabular-nums">
                {compareItems.length}
              </span>
            )}
          </NavLink>

          <NavLink to="/paket" aria-label="Paket Budget" className={navLinkClass}>
            <FaWallet className="text-xs" />
            <span className="hidden sm:inline">Paket Budget</span>
          </NavLink>

          <NavLink to="/papan-dicari" className={navLinkClass}>
            <FaBullhorn className="text-xs" />
            <span className="hidden sm:inline">Papan dicari</span>
          </NavLink>

          <NavLink to="/riwayat" className={navLinkClass}>
            <FaHistory className="text-xs" />
            <span className="hidden sm:inline">Riwayat</span>
          </NavLink>

          <NavLink
            to="/cart"
            aria-label="Keranjang Belanja"
            className={({ isActive }) =>
              `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-brand text-brand-ink font-semibold"
                  : "border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100"
              }`
            }
          >
            <FaShoppingCart className="text-xs" />
            <span className="hidden lg:inline">Keranjang</span>
            {totalItems > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white tabular-nums">
                {totalItems}
              </span>
            )}
          </NavLink>

          <div className="ml-1 flex items-center gap-1.5 border-l border-zinc-200 pl-2">
            {isAuthenticated ? (
              <>
                <NavLink to="/akun" className={navLinkClass}>
                  <FaUserCircle className="text-sm" />
                  <span className="hidden max-w-28 truncate sm:inline">
                    {user?.full_name || "Akun Saya"}
                  </span>
                  <span
                    className={`hidden rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase md:inline ${
                      user?.role === "seller"
                        ? "bg-brand-soft text-brand-ink ring-1 ring-brand-border"
                        : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {user?.role === "seller" ? "Seller" : "Buyer"}
                  </span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Keluar"
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                >
                  <FaSignOutAlt className="text-xs" />
                  <span className="hidden md:inline">Keluar</span>
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-brand text-brand-ink"
                      : "bg-brand text-brand-ink hover:bg-brand-hover"
                  }`
                }
              >
                <FaSignInAlt className="text-xs" />
                <span>Masuk / Daftar</span>
              </NavLink>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
