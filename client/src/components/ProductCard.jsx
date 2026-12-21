import { useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowDown, FaBalanceScale, FaCheck } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";
import { useLanguage } from "../context/LanguageContext";
import { recordProductActivity } from "../services/historyService";
import { formatRupiah } from "../utils/currency";
import { FaShoppingCart } from "react-icons/fa";

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isInCompare, toggleCompare } = useCompare();
  const { lang } = useLanguage();
  const [added, setAdded] = useState(false);
  const compared = isInCompare(product.id);

  const handleRecordView = () => {
    recordProductActivity(product, "viewed", 1).catch((err) => {
      console.error("Gagal mencatat riwayat dilihat:", err);
    });
  };

  const handleAddToCart = () => {
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-lg border bg-white transition-colors ${
        product.hasPriceDrop
          ? "border-rose-200 hover:border-rose-300"
          : "border-zinc-200 hover:border-zinc-300"
      }`}
    >
      <Link
        to={`/product/${product.id}`}
        onClick={handleRecordView}
        className="relative flex h-44 items-center justify-center bg-white p-5 sm:h-52 sm:p-6"
      >
        <img
          src={product.image}
          alt={product.title}
          className="max-h-36 w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:max-h-40"
          loading="lazy"
        />
        <span className="absolute top-3 left-3 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-600">
          {product.category}
        </span>
        {product.hasPriceDrop && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-0.5 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
            <FaArrowDown className="text-[9px]" />
            {product.priceDropPercent}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between border-t border-zinc-100 p-4">
        <div>
          <Link to={`/product/${product.id}`} onClick={handleRecordView}>
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-900 transition-colors group-hover:text-zinc-600">
              {product.title}
            </h3>
          </Link>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500 tabular-nums">
            <span className="text-amber-500">★</span>
            <span className="font-semibold text-zinc-700">
              {product.rating?.rate ?? "-"}
            </span>
            <span>({product.rating?.count ?? 0})</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex min-h-[2.25rem] flex-col justify-center tabular-nums">
            {product.hasPriceDrop && product.originalPrice ? (
              <>
                <span className="text-base font-bold leading-tight text-rose-600">
                  {formatRupiah(product.price.toFixed(2))}
                </span>
                <span className="text-xs text-zinc-400 line-through">
                  {formatRupiah(product.originalPrice.toFixed(2))}
                </span>
              </>
            ) : (
              <span className="text-base font-bold text-zinc-900">
                {formatRupiah(product.price.toFixed(2))}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleCompare(product)}
              title={
                compared
                  ? lang === "en"
                    ? "Remove from comparison"
                    : "Hapus dari perbandingan"
                  : lang === "en"
                    ? "Compare product"
                    : "Bandingkan produk"
              }
              aria-label={
                compared
                  ? lang === "en"
                    ? "Remove from comparison"
                    : "Hapus dari perbandingan"
                  : lang === "en"
                    ? "Compare product"
                    : "Bandingkan produk"
              }
              className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors active:scale-95 ${
                compared
                  ? "border-brand bg-brand text-brand-ink"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <FaBalanceScale />
            </button>
            <button
              type="button"
              onClick={handleAddToCart}
              aria-label={lang === "en" ? "Add to cart" : "Tambah ke keranjang"}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-brand-ink transition-colors active:scale-95 ${
                added
                  ? "bg-brand-soft ring-1 ring-brand-border hover:bg-brand"
                  : "bg-brand hover:bg-brand-hover"
              }`}
            >
              {added ? (
                <>
                  <FaCheck className="text-[10px]" />{" "}
                  {lang === "en" ? "Added" : "Ditambah"}
                </>
              ) : (
                <FaShoppingCart />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
