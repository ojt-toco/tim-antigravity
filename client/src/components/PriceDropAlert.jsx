import { useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowDown, FaChevronDown, FaChevronUp } from "react-icons/fa";
import { useLanguage } from "../context/LanguageContext";
import { formatRupiah } from "../utils/currency";

export default function PriceDropAlert({ products }) {
  const [expanded, setExpanded] = useState(true);
  const { lang } = useLanguage();

  if (!products || products.length === 0) {
    return null;
  }

  const t =
    lang === "en"
      ? {
          badge: "Price drop",
          title: `${products.length} products dropped in price`,
          subtitle: "Automatically prioritized at the top",
          hide: "Hide",
          show: "Show",
        }
      : {
          badge: "Turun harga",
          title: `${products.length} produk turun harga`,
          subtitle: "Otomatis diprioritaskan di urutan teratas",
          hide: "Tutup",
          show: "Tampilkan",
        };

  return (
    <section
      aria-label="Price drop alert"
      className="mb-6 overflow-hidden rounded-lg border border-rose-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-1 text-[11px] font-bold tracking-wide text-white uppercase">
            <FaArrowDown className="text-[9px]" />
            {t.badge}
          </span>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2 className="text-sm font-bold text-zinc-900">{t.title}</h2>
            <span className="hidden text-xs text-zinc-500 sm:inline">
              {t.subtitle}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          {expanded ? (
            <>
              {t.hide} <FaChevronUp className="text-[10px]" />
            </>
          ) : (
            <>
              {t.show} <FaChevronDown className="text-[10px]" />
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto p-4 sm:px-5 lg:grid lg:grid-cols-5 lg:overflow-visible">
          {products.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="group flex w-52 shrink-0 snap-start flex-col justify-between rounded-lg border border-zinc-200 bg-[#FAFAF9] p-3 transition-colors hover:border-rose-300 hover:bg-white lg:w-auto"
            >
              <div className="relative flex h-24 items-center justify-center rounded-md bg-white p-2">
                <img
                  src={product.image}
                  alt={product.title}
                  className="max-h-20 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-md bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  -{product.priceDropPercent}%
                </span>
              </div>

              <div className="mt-2.5">
                <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-zinc-800 group-hover:text-rose-600">
                  {product.title}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
                  <span className="text-sm font-bold text-rose-600">
                    {formatRupiah(product.price)}
                  </span>
                  <span className="text-xs text-zinc-400 line-through">
                    {formatRupiah(product.originalPrice)}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
