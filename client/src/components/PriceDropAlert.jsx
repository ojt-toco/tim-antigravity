import { useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowDown, FaBell, FaChevronDown, FaChevronUp } from "react-icons/fa";

export default function PriceDropAlert({ products }) {
  const [expanded, setExpanded] = useState(true);

  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Price Drop Alert"
      className="mb-6 overflow-hidden rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 via-white to-amber-50 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-sm text-white shadow-xs">
            <FaBell />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Price Drop Alert
              </h2>
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
                {products.length} Produk Turun Harga
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Produk dengan penurunan harga terbaru otomatis ditampilkan paling atas.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
        >
          {expanded ? (
            <>
              Sembunyikan <FaChevronUp className="text-[10px]" />
            </>
          ) : (
            <>
              Lihat Semua <FaChevronDown className="text-[10px]" />
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
          {products.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="group flex items-center gap-3 rounded-xl border border-rose-100 bg-white p-3 transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-sm lg:flex-col lg:items-stretch"
            >
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-50 p-2 lg:h-24 lg:w-full">
                <img
                  src={product.image}
                  alt={product.title}
                  className="max-h-full w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute -top-1.5 -right-1.5 inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
                  <FaArrowDown className="text-[9px]" />
                  {product.priceDropPercent}%
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-xs font-semibold text-slate-800 group-hover:text-rose-600">
                  {product.title}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
                  <span className="text-sm font-bold text-rose-600">
                    ${product.price.toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-400 line-through">
                    ${product.originalPrice.toFixed(2)}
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
