import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaArrowDown, FaCheck } from "react-icons/fa";
import { getProductById } from "../services/api";
import { enrichProductWithPriceDrop } from "../services/priceDropService";
import { formatRupiah } from "../utils/currency";
import { useCart } from "../context/CartContext";

export default function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");
        const data = await getProductById(id);
        if (!active) return;
        setProduct(enrichProductWithPriceDrop(data));
      } catch (err) {
        if (!active) return;
        setError("Produk tidak ditemukan atau gagal dimuat.");
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-96 animate-pulse rounded-lg border border-zinc-200 bg-white p-8" />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-left text-rose-700">
          <p className="text-sm font-medium">{error || "Produk tidak ditemukan."}</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
          >
            Kembali ke beranda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
        <Link to="/" className="font-medium hover:text-zinc-900">
          Beranda
        </Link>
        <span>/</span>
        <span className="capitalize text-zinc-600">{product.category}</span>
        <span>/</span>
        <span className="line-clamp-1 font-medium text-zinc-900">
          {product.title}
        </span>
      </nav>

      <div className="grid gap-6 rounded-lg border border-zinc-200 bg-white p-4 sm:p-6 md:grid-cols-2 md:gap-8 md:p-8">
        <div className="group flex items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-[#FAFAF9] p-6 sm:p-8">
          <img
            src={product.image}
            alt={product.title}
            className="max-h-64 w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:max-h-80"
          />
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <span className="inline-block rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-semibold capitalize text-zinc-700">
              {product.category}
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
              {product.title}
            </h1>

            <div className="mt-3 flex items-center gap-2 text-sm text-zinc-600 tabular-nums">
              <span className="text-amber-500">★</span>
              <span className="font-semibold text-zinc-900">
                {product.rating?.rate ?? "-"}
              </span>
              <span>({product.rating?.count ?? 0} ulasan)</span>
            </div>

            {product.hasPriceDrop && product.originalPrice ? (
              <div className="mt-5 flex flex-wrap items-center gap-3 tabular-nums">
                <span className="text-2xl font-bold text-rose-600 sm:text-3xl">
                  {formatRupiah(product.price)}
                </span>
                <span className="text-base text-zinc-400 line-through sm:text-lg">
                  {formatRupiah(product.originalPrice)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                  <FaArrowDown className="text-[10px]" />
                  Turun {product.priceDropPercent}%
                </span>
              </div>
            ) : (
              <p className="mt-5 text-2xl font-bold text-zinc-900 tabular-nums sm:text-3xl">
                {formatRupiah(product.price)}
              </p>
            )}

            <p className="mt-4 text-sm leading-relaxed text-zinc-600">
              {product.description}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-6">
            <div className="flex items-center rounded-lg border border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
                className="cursor-pointer px-3.5 py-2.5 text-zinc-600 transition-colors hover:bg-zinc-100"
              >
                -
              </button>
              <span className="min-w-10 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tambah jumlah"
                className="cursor-pointer px-3.5 py-2.5 text-zinc-600 transition-colors hover:bg-zinc-100"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-brand-ink transition-colors active:scale-95 ${
                added
                  ? "bg-brand-soft ring-1 ring-brand-border hover:bg-brand"
                  : "bg-brand hover:bg-brand-hover"
              }`}
            >
              {added ? (
                <>
                  <FaCheck className="text-xs" /> Ditambahkan ke keranjang
                </>
              ) : (
                "Tambah ke keranjang"
              )}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
