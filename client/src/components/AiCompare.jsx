import { useState } from "react";

const API =
  import.meta.env.VITE_API_URL || "https://toco-2-server.ojttracker.workers.dev";

const GRID = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

export default function AiCompare({ items }) {
  const [kebutuhan, setKebutuhan] = useState("");
  const [hasil, setHasil] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sameCategory = new Set(items.map((p) => p.category)).size === 1;

  const judul = (id) => items.find((p) => p.id === id)?.title ?? `Produk #${id}`;

  async function bandingkan() {
    setLoading(true);
    setError("");
    setHasil(null);
    try {
      const ids = items.map((p) => p.id);
      const res = await fetch(`${API}/api/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, kebutuhan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membandingkan");
      setHasil({ ...data, ids });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
      <h2 className="text-lg font-bold text-zinc-900">Rekomendasi AI</h2>
      <p className="mt-1 text-sm text-zinc-600">
        AI akan membandingkan {items.length} produk yang ada di tabel.
      </p>

      {!sameCategory && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
          Produk harus dari kategori yang sama. Hapus produk yang kategorinya
          berbeda untuk memakai rekomendasi AI.
        </p>
      )}

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          value={kebutuhan}
          onChange={(e) => setKebutuhan(e.target.value)}
          maxLength={200}
          placeholder="Kebutuhanmu, misalnya: untuk kerja harian (opsional)"
          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
        />
        <button
          type="button"
          onClick={bandingkan}
          disabled={loading || !sameCategory}
          className="cursor-pointer rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-ink hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Menganalisis..." : "Tanya AI"}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {hasil && (
        <div className="mt-4">
          <p className="font-semibold text-brand-link">
            {hasil.pemenang === "SERI"
              ? "Produk-produk ini seimbang"
              : `Lebih disarankan: ${judul(Number(hasil.pemenang))}`}
          </p>
          <p className="mt-1 text-sm text-slate-600">{hasil.alasan}</p>

          <div className={`mt-4 grid gap-4 ${GRID[hasil.ids.length] || GRID[2]}`}>
            {hasil.ids.map((id) => {
              const info = hasil.produk.find((p) => p.id === id);
              const isWinner = hasil.pemenang === String(id);
              return (
                <div
                  key={id}
                  className={`rounded-lg p-4 text-sm ${
                    isWinner
                      ? "bg-brand-soft ring-1 ring-brand-border"
                      : "bg-slate-50"
                  }`}
                >
                  <h3 className="line-clamp-2 font-semibold text-slate-800">
                    {judul(id)}
                  </h3>
                  {isWinner && (
                    <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-brand-ink">
                      Pilihan AI
                    </span>
                  )}
                  <ul className="mt-2 space-y-1">
                    {(info?.kelebihan ?? []).map((t, i) => (
                      <li key={`plus-${i}`} className="text-brand-link">
                        + {t}
                      </li>
                    ))}
                    {(info?.kekurangan ?? []).map((t, i) => (
                      <li key={`minus-${i}`} className="text-red-600">
                        - {t}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Dibuat oleh AI dan bisa keliru. Cek lagi detail produknya.
          </p>
        </div>
      )}
    </section>
  );
}