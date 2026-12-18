import { useState } from "react";
import { susunPaket, susunPaketAI } from "../services/paketService";

export default function Paket() {
  const [budget, setBudget] = useState("");
  const [category, setCategory] = useState("");
  const [hasil, setHasil] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [teks, setTeks] = useState("");
  const [dariAI, setDariAI] = useState(false);

  const susun = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await susunPaket(Number(budget), category);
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
    <div className="max-w-xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Paket Sesuai Budget</h1>

      <form onSubmit={susunDariTeks} className="flex flex-col gap-3 mb-6">
        <textarea
          required
          rows={6}
          placeholder="Contoh: baru pindah kos, budget 500 ribu"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          className="border rounded p-2 resize-none"
        />
        <p>kurs yang dipakai 1 USD = 18.000 </p>
        <button disabled={loading} className="bg-green-600 text-white rounded p-2">
          {loading ? "Memproses..." : "Susun dengan AI"}
        </button>
      </form>
      <form onSubmit={susun} className="flex flex-col gap-3">
        <input type="number" min="1" required placeholder="Budget (USD)"
          value={budget} onChange={(e) => setBudget(e.target.value)}
          className="border rounded p-2" />
        <select value={category} onChange={(e) => setCategory(e.target.value)}
          className="border rounded p-2">
          <option value="">Semua kategori</option>
          <option value="electronics">Elektronik</option>
          <option value="jewelery">Perhiasan</option>
          <option value="men's clothing">Pakaian pria</option>
          <option value="women's clothing">Pakaian wanita</option>
        </select>
        <button disabled={loading} className="bg-green-600 text-white rounded p-2">
          {loading ? "Menyusun..." : "Susun Paket"}
        </button>
      </form>

      {error && <p className="text-red-600 mt-3">{error}</p>}

      {hasil && (
        <div className="mt-4">
          {dariAI && (
            <div className="mb-3 rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
              <p className="font-semibold">Paket ini disusun oleh AI</p>
              <p>
                AI membaca budget Rp{hasil.budget_rp?.toLocaleString("id-ID")}
                {hasil.category ? `, kategori ${hasil.category}` : ", semua kategori"}.
                Hasilnya bisa saja kurang tepat, silakan periksa kembali sebelum membeli.
              </p>
            </div>
          )}
          {hasil.items.length === 0 && <p>Budget belum cukup.</p>}
          {hasil.items.map((p) => (
            <div key={p.id} className="flex gap-3 items-center border-b py-2">
              <img src={p.image} alt={p.title} className="w-14 h-14 object-contain" />
              <span className="flex-1">{p.title}</span>
              <span>${p.price}</span>
            </div>
          ))}
          <p className="font-bold mt-3">Total: ${hasil.total} (sisa ${hasil.sisa})</p>
        </div>
      )}
    </div>
  );
}