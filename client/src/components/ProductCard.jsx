import { Link } from "react-router-dom";
import { FaArrowDown, FaBalanceScale } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";
import { recordProductActivity } from "../services/historyService";

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isInCompare, toggleCompare } = useCompare();
  const compared = isInCompare(product.id);

  const handleRecordView = () => {
    recordProductActivity(product, "viewed", 1).catch((err) => {
      console.error("Gagal mencatat riwayat dilihat:", err);
    });
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/product/${product.id}`}
        onClick={handleRecordView}
        className="relative flex h-56 items-center justify-center bg-white p-6"
      >
        <img
          src={product.image}
          alt={product.title}
          className="max-h-44 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute top-3 left-3 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
          {product.category}
        </span>
        {product.hasPriceDrop && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-xs">
            <FaArrowDown className="text-[10px]" />
            {product.priceDropPercent}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between border-t border-slate-100 p-4">
        <div>
          <Link to={`/product/${product.id}`} onClick={handleRecordView}>
            <h3 className="line-clamp-2 text-sm font-semibold text-slate-800 transition-colors group-hover:text-indigo-600">
              {product.title}
            </h3>
          </Link>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <span className="text-amber-500">★</span>
            <span className="font-medium text-slate-700">
              {product.rating?.rate ?? "-"}
            </span>
            <span>({product.rating?.count ?? 0})</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex flex-col">
            {product.hasPriceDrop && product.originalPrice ? (
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-lg font-bold text-rose-600">
                  ${product.price.toFixed(2)}
                </span>
                <span className="text-xs text-slate-400 line-through">
                  ${product.originalPrice.toFixed(2)}
                </span>
              </div>
            ) : (
              <span className="text-lg font-bold text-slate-900">
                ${product.price.toFixed(2)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleCompare(product)}
              title={compared ? "Hapus dari perbandingan" : "Bandingkan produk"}
              className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors active:scale-95 ${
                compared
                  ? "border-indigo-600 bg-indigo-50 text-indigo-600"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FaBalanceScale />
            </button>
            <button
              type="button"
              onClick={() => addToCart(product)}
              className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 active:scale-95"
            >
              + Keranjang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
