import { useState } from "react";

const API = import.meta.env.VITE_API_URL || "https://toco-2-server.ojttracker.workers.dev";

export default function AiCompare({ items }) {
  const [idA, setIdA] = useState(items[0].id);
  const [idB, setIdB] = useState(items[1].id);
  const [kebutuhan, setKebutuhan] = useState("");
  const [hasil, setHasil] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const judul = (id) => items.find((p) => p.id === id)?.title;

  function pilih(setter, value) {
    setter(Number(value));
    setHasil(null);
    setError("");
  }

  async function bandingkan() {
    setLoading(true);
    setError("");
    setHasil(null);
    try {
      const res = await fetch(`${API}/api/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idA, idB, kebutuhan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      // simpan juga ID yang dianalisis, supaya judul hasil selalu cocok
      setHasil({ ...data, idA, idB });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
      <h2 className="text-lg font-bold text-zinc-900">Rekomendasi AI</h2>

      {items.length > 2 && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {[
            [idA, setIdA, idB],
            [idB, setIdB, idA],
          ].map(([value, setter, other], i) => (
            <select
              key={i}
              value={value}
              disabled={loading}
              onChange={(e) => pilih(setter, e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-2 text-sm"
            >
              {items.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === other}>
                  {p.title}
                </option>
              ))}
            </select>
          ))}
        </div>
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
          disabled={loading}
          className="cursor-pointer rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-ink hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? "Menganalisis..." : "Tanya AI"}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {hasil && (
        <div className="mt-4">
          <p className="font-semibold text-brand-link">
            {hasil.pemenang === "SERI"
              ? "Keduanya seimbang"
              : `Lebih disarankan: ${judul(hasil.pemenang === "A" ? hasil.idA : hasil.idB)}`}
          </p>
          <p className="mt-1 text-sm text-slate-600">{hasil.alasan}</p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {["A", "B"].map((k) => (
              <div key={k} className="rounded-lg bg-slate-50 p-4 text-sm">
                <h3 className="font-semibold text-slate-800">{judul(hasil[`id${k}`])}</h3>
                <ul className="mt-2 space-y-1">
                  {hasil[`kelebihan${k}`].map((t, i) => (
                    <li key={`plus-${i}`} className="text-brand-link">+ {t}</li>
                  ))}
                  {hasil[`kekurangan${k}`].map((t, i) => (
                    <li key={`minus-${i}`} className="text-red-600">- {t}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Dibuat oleh AI dan bisa keliru. Cek lagi detail produknya.
          </p>
        </div>
      )}
    </section>
  );
}