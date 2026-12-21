import { useState } from "react";
import { susunPaket, susunPaketAI } from "../services/paketService";
import { KURS_USD_IDR, formatRupiah } from "../utils/currency";
import {FaShoppingCart} from "react-icons/fa"
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function Paket() {
  const [budget, setBudget] = useState("");
  const [category, setCategory] = useState("");
  const [hasil, setHasil] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [teks, setTeks] = useState("");
  const [dariAI, setDariAI] = useState(false);

  const navigate = useNavigate();
  const { addToCart } = useCart();

  const keKeranjang = (produk) => {
    addToCart(produk);
    navigate("/cart");
  };

  const susun = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const budgetUSD = Number(budget) / KURS_USD_IDR;
      const data = await susunPaket(budgetUSD, category);
      setHasil(data);
      setDariAI(false);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghubungi server");
    } finally {
      setLoading(false);
    }
  };

  const susunDariTeks = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      setHasil(await susunPaketAI(teks));
      setDariAI(true);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghubungi server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-xl font-bold text-zinc-900 sm:text-2xl">
        Paket sesuai budget
      </h1>
      <p className="text-sm text-gray-400 italic my-3">Bingung ingin belanja apa? Masukan keperluan anda atau kebutuhan anda. Contoh: baru pindah kos, budget 500 ribu</p>

      <form
        onSubmit={susunDariTeks}
        className="mt-5 flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:p-5"
      >
        <label htmlFor="paket-ai-text" className="text-sm font-semibold text-zinc-800">
          Susun dengan AI
        </label>
        <textarea
          id="paket-ai-text"
          required
          rows={4}
          placeholder="Masukan keperluan anda atau kebutuhan anda. Contoh: baru pindah kos, budget 500 ribu"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          className="w-full resize-none rounded-lg border border-zinc-200 p-3 text-sm text-zinc-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
        />
        <button
          disabled={loading}
          className="w-full cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-brand-hover disabled:opacity-50 sm:w-auto sm:self-start"
        >
          {loading ? "Memproses..." : "Susun dengan AI"}
        </button>
      </form>

      <form
        onSubmit={susun}
        className="mt-4 flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:p-5"
      >
        <span className="text-sm font-semibold text-zinc-800">
          Atau isi manual (Rupiah)
        </span>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="number"
            min="10000"
            step="1000"
            required
            placeholder="Budget (Rp)"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-sm text-zinc-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700 outline-none focus:border-brand"
          >
            <option value="">Semua kategori</option>
            <option value="electronics">Elektronik</option>
            <option value="jewelery">Perhiasan</option>
            <option value="men's clothing">Pakaian pria</option>
            <option value="women's clothing">Pakaian wanita</option>
          </select>
        </div>
        <button
          disabled={loading}
          className="w-full cursor-pointer rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-brand-hover disabled:opacity-50 sm:w-auto sm:self-start"
        >
          {loading ? "Menyusun..." : "Susun paket"}
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {hasil && (
        <section className="mt-5 rounded-lg border border-zinc-200 bg-white p-4 sm:p-5">
          {dariAI && (
            <div className="mb-4 rounded-lg border border-brand-border bg-brand-soft p-3 text-xs leading-relaxed text-brand-ink sm:text-sm">
              <p className="font-semibold">Paket ini disusun oleh AI</p>
              <p className="mt-1">
                AI membaca budget Rp{hasil.budget_rp?.toLocaleString("id-ID")}
                {hasil.category
                  ? `, kategori ${hasil.category}`
                  : ", semua kategori"}
                . Hasilnya bisa saja kurang tepat, silakan periksa kembali
                sebelum membeli.
              </p>
            </div>
          )}

          {hasil.items.length === 0 ? (
            <p className="text-sm text-zinc-600">Budget belum cukup.</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {hasil.items.map((p) => (
                <div key={p.id} className="flex items-center gap-3 py-3">
                  <img
                    src={p.image}
                    alt={p.title}
                    className="h-12 w-12 shrink-0 rounded-md border border-zinc-100 bg-white object-contain p-1 sm:h-14 sm:w-14"
                  />
                  <span className="min-w-0 flex-1 text-sm font-medium text-zinc-800 line-clamp-2">
                    {p.title}
                  </span>
                  <span className="shrink-0 text-sm font-bold text-zinc-900 tabular-nums">
                    {formatRupiah(p.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => keKeranjang(p)}
                    title="Tambah ke keranjang"
                    aria-label={`Tambah ${p.title} ke keranjang`}
                    className="shrink-0 cursor-pointer rounded-md p-2 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    <FaShoppingCart />
                  </button>
                </div>
              ))}
            </div>
          )}

          <p className="mt-3 border-t border-zinc-200 pt-3 text-sm font-bold text-zinc-900 tabular-nums">
            Total: {formatRupiah(hasil.total)} (sisa {formatRupiah(hasil.sisa)})
          </p>
        </section>
      )}
    </main>
  );
}
