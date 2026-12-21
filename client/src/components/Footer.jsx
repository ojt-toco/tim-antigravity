import { Link } from "react-router-dom";
import { FaGlobe } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const COPY = {
  id: {
    tagline:
      "Katalog belanja dengan pantauan penurunan harga, komparasi produk AI, dan penyusunan paket sesuai budget.",
    featuresTitle: "Fitur utama",
    products: "Produk",
    compare: "Bandingkan",
    budgetPack: "Paket budget",
    wantedBoard: "Papan dicari",
    history: "Riwayat",
    shoppingTitle: "Belanja & info",
    cart: "Keranjang belanja",
    account: "Akun saya",
    login: "Masuk / Daftar",
    rateNote: "Kurs referensi: 1 USD = Rp18.000",
    rights: "Katalog & komparasi produk",
    switchLabel: "Ganti bahasa ke English",
  },
  en: {
    tagline:
      "Shopping catalog with price drop tracking, AI product comparison, and smart budget bundles.",
    featuresTitle: "Main features",
    products: "Products",
    compare: "Compare",
    budgetPack: "Budget bundle",
    wantedBoard: "Wanted board",
    history: "History",
    shoppingTitle: "Shopping & info",
    cart: "Shopping cart",
    account: "My account",
    login: "Sign in / Register",
    rateNote: "Reference rate: 1 USD = Rp18,000",
    rights: "Product catalog & comparison",
    switchLabel: "Switch language to Indonesian",
  },
};

export default function Footer() {
  const { isAuthenticated } = useAuth();
  const { lang, setLang } = useLanguage();
  const t = COPY[lang] || COPY.id;

  return (
    <footer className="mt-12 border-t border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="inline-flex h-8 items-center justify-center rounded-lg bg-brand px-2.5 text-sm font-bold tracking-tight text-brand-ink">
                Toco
              </span>
              <span className="text-base font-bold tracking-tight text-zinc-900">
                toco.id
              </span>
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-zinc-600 sm:text-sm">
              {t.tagline}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold tracking-wider text-zinc-900 uppercase">
              {t.featuresTitle}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-zinc-600">
              <li>
                <Link to="/" className="transition-colors hover:text-zinc-900">
                  {t.products}
                </Link>
              </li>
              <li>
                <Link
                  to="/compare"
                  className="transition-colors hover:text-zinc-900"
                >
                  {t.compare}
                </Link>
              </li>
              <li>
                <Link
                  to="/paket"
                  className="transition-colors hover:text-zinc-900"
                >
                  {t.budgetPack}
                </Link>
              </li>
              <li>
                <Link
                  to="/papan-dicari"
                  className="transition-colors hover:text-zinc-900"
                >
                  {t.wantedBoard}
                </Link>
              </li>
              <li>
                <Link
                  to="/riwayat"
                  className="transition-colors hover:text-zinc-900"
                >
                  {t.history}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold tracking-wider text-zinc-900 uppercase">
              {t.shoppingTitle}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-zinc-600">
              <li>
                <Link
                  to="/cart"
                  className="transition-colors hover:text-zinc-900"
                >
                  {t.cart}
                </Link>
              </li>
              <li>
                <Link
                  to={isAuthenticated ? "/akun" : "/login"}
                  className="transition-colors hover:text-zinc-900"
                >
                  {isAuthenticated ? t.account : t.login}
                </Link>
              </li>
            </ul>
            <p className="mt-4 inline-block rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 tabular-nums">
              {t.rateNote}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6">
          <p className="text-xs text-zinc-500">
            © 2026 toco.id · {t.rights}
          </p>

          <div
            role="group"
            aria-label={t.switchLabel}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-[#FAFAF9] p-1"
          >
            <span className="px-2 text-zinc-500" aria-hidden="true">
              <FaGlobe className="text-xs" />
            </span>
            <button
              type="button"
              onClick={() => setLang("id")}
              aria-pressed={lang === "id"}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                lang === "id"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900"
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                lang === "en"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
