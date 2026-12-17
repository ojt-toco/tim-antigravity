import { Link, NavLink } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";
import {
  FaBalanceScale,
  FaBullhorn,
  FaHistory,
  FaShoppingCart,
  FaWallet
} from "react-icons/fa";

export default function Navbar() {
  const { totalItems } = useCart();
  const { compareItems } = useCompare();

  const navLinkClass = ({ isActive }) =>
    `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-zinc-900 text-white"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-sm font-bold tracking-tight text-white">
            AS
          </span>
          <span className="hidden text-base font-bold tracking-tight text-zinc-900 sm:inline">
            Antigravity Shop
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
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
            <span className="hidden sm:inline">Papan Dicari</span>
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
                  ? "bg-zinc-900 text-white"
                  : "border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100"
              }`
            }
          >
            <FaShoppingCart className="text-xs" />
            <span className="hidden sm:inline">Keranjang</span>
            {totalItems > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white tabular-nums">
                {totalItems}
              </span>
            )}
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
