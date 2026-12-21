import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import {
  FaBalanceScale,
  FaBars,
  FaBullhorn,
  FaHistory,
  FaShoppingCart,
  FaSignInAlt,
  FaSignOutAlt,
  FaTimes,
  FaUserCircle,
  FaWallet,
} from "react-icons/fa";

export default function Navbar() {
  const { totalItems } = useCart();
  const { compareItems } = useCompare();
  const { user, isAuthenticated, logout } = useAuth();
  const { lang } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const labels =
    lang === "en"
      ? {
          products: "Products",
          compare: "Compare",
          budget: "Budget bundle",
          wanted: "Wanted board",
          history: "History",
          cart: "Cart",
          account: "My account",
          logout: "Sign out",
          login: "Sign in / Register",
          logoutToast: "Signed out successfully.",
        }
      : {
          products: "Produk",
          compare: "Bandingkan",
          budget: "Paket budget",
          wanted: "Papan dicari",
          history: "Riwayat",
          cart: "Keranjang",
          account: "Akun saya",
          logout: "Keluar",
          login: "Masuk / Daftar",
          logoutToast: "Berhasil keluar dari akun.",
        };

  const navLinkClass = ({ isActive }) =>
    `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-brand text-brand-ink font-semibold"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-brand text-brand-ink font-semibold"
        : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    closeMobileMenu();
    await logout();
    showToast(labels.logoutToast, "info");
    navigate("/papan-dicari");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="inline-flex h-8 w-auto items-center justify-center whitespace-nowrap rounded-lg bg-brand px-2.5 text-sm font-bold tracking-tight text-zinc-900">
            Toco
          </span>
          <span className="text-base font-bold tracking-tight text-zinc-900">
            toco.id
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1.5 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            <span>{labels.products}</span>
          </NavLink>

          <NavLink to="/compare" className={navLinkClass}>
            <FaBalanceScale className="text-xs" />
            <span>{labels.compare}</span>
            {compareItems.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white tabular-nums">
                {compareItems.length}
              </span>
            )}
          </NavLink>

          <NavLink to="/paket" aria-label={labels.budget} className={navLinkClass}>
            <FaWallet className="text-xs" />
            <span>{labels.budget}</span>
          </NavLink>

          <NavLink to="/papan-dicari" className={navLinkClass}>
            <FaBullhorn className="text-xs" />
            <span>{labels.wanted}</span>
          </NavLink>

          <NavLink to="/riwayat" className={navLinkClass}>
            <FaHistory className="text-xs" />
            <span>{labels.history}</span>
          </NavLink>

          <NavLink
            to="/cart"
            aria-label={labels.cart}
            className={({ isActive }) =>
              `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-brand text-brand-ink font-semibold"
                  : "border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100"
              }`
            }
          >
            <FaShoppingCart className="text-xs" />
            <span className="hidden lg:inline">{labels.cart}</span>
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
                  <span className="max-w-28 truncate">
                    {user?.full_name || labels.account}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase ${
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
                  title={labels.logout}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                >
                  <FaSignOutAlt className="text-xs" />
                  <span>{labels.logout}</span>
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
                <span>{labels.login}</span>
              </NavLink>
            )}
          </div>
        </nav>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 md:hidden">
          <NavLink
            to="/cart"
            onClick={closeMobileMenu}
            aria-label="Keranjang Belanja"
            className={({ isActive }) =>
              `relative flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-brand text-brand-ink font-semibold"
                  : "border border-zinc-200 bg-white text-zinc-800"
              }`
            }
          >
            <FaShoppingCart className="text-sm" />
            {totalItems > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white tabular-nums">
                {totalItems}
              </span>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100"
          >
            {mobileMenuOpen ? (
              <FaTimes className="text-sm" />
            ) : (
              <FaBars className="text-sm" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navigasi mobile"
          className="border-t border-zinc-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <NavLink
              to="/"
              end
              onClick={closeMobileMenu}
              className={mobileNavLinkClass}
            >
              <span>{labels.products}</span>
            </NavLink>

            <NavLink
              to="/compare"
              onClick={closeMobileMenu}
              className={mobileNavLinkClass}
            >
              <span className="flex items-center gap-2">
                <FaBalanceScale className="text-xs" />
                {labels.compare}
              </span>
              {compareItems.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-xs font-bold text-white tabular-nums">
                  {compareItems.length}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/paket"
              onClick={closeMobileMenu}
              className={mobileNavLinkClass}
            >
              <span className="flex items-center gap-2">
                <FaWallet className="text-xs" />
                {labels.budget}
              </span>
            </NavLink>

            <NavLink
              to="/papan-dicari"
              onClick={closeMobileMenu}
              className={mobileNavLinkClass}
            >
              <span className="flex items-center gap-2">
                <FaBullhorn className="text-xs" />
                {labels.wanted}
              </span>
            </NavLink>

            <NavLink
              to="/riwayat"
              onClick={closeMobileMenu}
              className={mobileNavLinkClass}
            >
              <span className="flex items-center gap-2">
                <FaHistory className="text-xs" />
                {labels.history}
              </span>
            </NavLink>
          </div>

          <div className="mt-3 border-t border-zinc-200 pt-3">
            {isAuthenticated ? (
              <div className="flex flex-col gap-1.5">
                <NavLink
                  to="/akun"
                  onClick={closeMobileMenu}
                  className={mobileNavLinkClass}
                >
                  <span className="flex items-center gap-2">
                    <FaUserCircle className="text-sm" />
                    <span className="truncate">
                      {user?.full_name || labels.account}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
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
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-left text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                >
                  <FaSignOutAlt className="text-xs" />
                  <span>{labels.logout}</span>
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                onClick={closeMobileMenu}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2.5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
              >
                <FaSignInAlt className="text-xs" />
                <span>{labels.login}</span>
              </NavLink>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
