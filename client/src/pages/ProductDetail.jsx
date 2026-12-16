import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaArrowDown } from "react-icons/fa";
import { getProductById } from "../services/api";
import { enrichProductWithPriceDrop } from "../services/priceDropService";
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
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
          <p>{error || "Produk tidak ditemukan."}</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        ← Kembali ke Produk
      </Link>

      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-2 md:p-8">
        <div className="flex items-center justify-center rounded-xl bg-slate-50 p-8">
          <img
            src={product.image}
            alt={product.title}
            className="max-h-80 w-auto object-contain"
          />
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-600">
              {product.category}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              {product.title}
            </h1>

            <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <span className="text-amber-500">★</span>
              <span className="font-semibold text-slate-800">
                {product.rating?.rate ?? "-"}
              </span>
              <span>({product.rating?.count ?? 0} ulasan)</span>
            </div>

            {product.hasPriceDrop && product.originalPrice ? (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="text-3xl font-bold text-rose-600">
                  ${product.price.toFixed(2)}
                </span>
                <span className="text-lg text-slate-400 line-through">
                  ${product.originalPrice.toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
                  <FaArrowDown className="text-[10px]" />
                  Turun {product.priceDropPercent}%
                </span>
              </div>
            ) : (
              <p className="mt-5 text-3xl font-bold text-slate-900">
                ${product.price.toFixed(2)}
              </p>
            )}

            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-6">
            <div className="flex items-center rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="cursor-pointer px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                -
              </button>
              <span className="min-w-10 text-center text-sm font-semibold">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="cursor-pointer px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 cursor-pointer rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-95"
            >
              {added ? "✓ Ditambahkan ke Keranjang" : "Tambah ke Keranjang"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
