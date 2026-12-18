import { Link } from "react-router-dom";
import { FaBalanceScale, FaTimes, FaTrash } from "react-icons/fa";
import { useCompare } from "../context/CompareContext";
import { useCart } from "../context/CartContext";
import AiCompare from "../components/AiCompare";
import { formatRupiah } from "../utils/currency"

export default function Compare() {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();

  if (compareItems.length === 0) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-left">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-lg text-zinc-700">
            <FaBalanceScale />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-zinc-900">
            Belum ada produk untuk dibandingkan
          </h1>
          <p className="mt-2 max-w-lg text-sm text-zinc-600">
            Pilih minimal 2 produk dari halaman utama untuk membandingkan harga,
            rating, dan detailnya secara berdampingan.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            Jelajahi produk
          </Link>
        </div>
      </main>
    );
  }

  const lowestPrice = Math.min(...compareItems.map((item) => item.price));
  const highestRating = Math.max(
    ...compareItems.map((item) => item.rating?.rate ?? 0)
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">
            Bandingkan produk
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Menampilkan {compareItems.length} produk (maksimal 4 produk)
          </p>
        </div>

        <button
          type="button"
          onClick={clearCompare}
          className="flex cursor-pointer items-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
        >
          <FaTrash />
          Hapus semua
        </button>
      </div>

      {/* Mobile Card View */}
      <div className="space-y-4 md:hidden">
        {compareItems.map((product) => {
          const isBestPrice =
            compareItems.length > 1 && product.price === lowestPrice;
          const rate = product.rating?.rate ?? 0;
          const isBestRating =
            compareItems.length > 1 && rate === highestRating && rate > 0;

          return (
            <div
              key={product.id}
              className="rounded-lg border border-zinc-200 bg-white p-4"
            >
              <div className="flex items-start gap-3">
                <Link
                  to={`/product/${product.id}`}
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-zinc-100 bg-[#FAFAF9] p-2"
                >
                  <img
                    src={product.image}
                    alt={product.title}
                    className="max-h-16 w-auto object-contain"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${product.id}`}
                      className="line-clamp-2 text-sm font-semibold text-zinc-900 hover:text-zinc-600"
                    >
                      {product.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(product.id)}
                      title="Hapus dari perbandingan"
                      aria-label="Hapus dari perbandingan"
                      className="shrink-0 cursor-pointer rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                    >
                      <FaTimes className="text-xs" />
                    </button>
                  </div>

                  <span className="mt-1.5 inline-block rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-700">
                    {product.category}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3 text-xs">
                <div>
                  <span className="block text-zinc-500">Harga</span>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 tabular-nums">
                    <span
                      className={`text-sm font-bold ${
                        isBestPrice ? "text-brand-link" : "text-zinc-900"
                      }`}
                    >
                      {formatRupiah(product.price.toFixed(2))}
                    </span>
                    {isBestPrice && (
                      <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-brand-ink ring-1 ring-brand-border">
                        Termurah
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="block text-zinc-500">Rating</span>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 tabular-nums">
                    <span className="text-amber-500">★</span>
                    <span className="font-semibold text-zinc-800">
                      {product.rating?.rate ?? "-"}
                    </span>
                    <span className="text-zinc-500">
                      ({product.rating?.count ?? 0})
                    </span>
                    {isBestRating && (
                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
                        Tertinggi
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                {product.description}
              </p>

              <button
                type="button"
                onClick={() => addToCart(product)}
                className="mt-3 w-full cursor-pointer rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover active:scale-95"
              >
                + Keranjang
              </button>
            </div>
          );
        })}
      </div>

      {/* Desktop Table View */}
      <div className="hidden overflow-x-auto rounded-lg border border-zinc-200 bg-white md:block">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/60">
              <th className="w-40 p-4 font-semibold text-slate-700">Produk</th>
              {compareItems.map((product) => (
                <th key={product.id} className="min-w-[200px] p-4 align-top">
                  <div className="relative flex flex-col items-center rounded-lg border border-slate-100 bg-white p-4">
                    <button
                      type="button"
                      onClick={() => removeFromCompare(product.id)}
                      title="Hapus dari perbandingan"
                      className="absolute top-2 right-2 cursor-pointer rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600"
                    >
                      <FaTimes />
                    </button>
                    <Link
                      to={`/product/${product.id}`}
                      className="flex h-32 items-center justify-center"
                    >
                      <img
                        src={product.image}
                        alt={product.title}
                        className="max-h-28 w-auto object-contain"
                      />
                    </Link>
                    <Link
                      to={`/product/${product.id}`}
                      className="mt-3 line-clamp-2 text-left text-sm font-semibold text-zinc-800 hover:text-zinc-600"
                    >
                      {product.title}
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            <tr>
              <td className="bg-slate-50/40 p-4 font-medium text-slate-700">
                Harga
              </td>
              {compareItems.map((product) => {
                const isBestPrice =
                  compareItems.length > 1 && product.price === lowestPrice;
                return (
                  <td key={product.id} className="p-4">
                    <span
                      className={`text-base font-bold ${
                        isBestPrice ? "text-brand-link" : "text-slate-900"
                      }`}
                    >
                      {formatRupiah(product.price.toFixed(2))}
                    </span>
                    {isBestPrice && (
                      <span className="ml-2 inline-block rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink ring-1 ring-brand-border">
                        Termurah
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="bg-slate-50/40 p-4 font-medium text-slate-700">
                Kategori
              </td>
              {compareItems.map((product) => (
                <td key={product.id} className="p-4 capitalize text-slate-600">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {product.category}
                  </span>
                </td>
              ))}
            </tr>

            <tr>
              <td className="bg-slate-50/40 p-4 font-medium text-slate-700">
                Rating
              </td>
              {compareItems.map((product) => {
                const rate = product.rating?.rate ?? 0;
                const isBestRating =
                  compareItems.length > 1 && rate === highestRating && rate > 0;
                return (
                  <td key={product.id} className="p-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-amber-500">★</span>
                      <span className="font-semibold text-slate-800">
                        {product.rating?.rate ?? "-"}
                      </span>
                      <span className="text-xs text-slate-500">
                        ({product.rating?.count ?? 0} ulasan)
                      </span>
                      {isBestRating && (
                        <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                          Tertinggi
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="bg-slate-50/40 p-4 align-top font-medium text-slate-700">
                Deskripsi
              </td>
              {compareItems.map((product) => (
                <td
                  key={product.id}
                  className="p-4 align-top text-xs leading-relaxed text-slate-600"
                >
                  {product.description}
                </td>
              ))}
            </tr>

            <tr>
              <td className="bg-slate-50/40 p-4 font-medium text-slate-700">
                Aksi
              </td>
              {compareItems.map((product) => (
                <td key={product.id} className="p-4">
                  <button
                    type="button"
                    onClick={() => addToCart(product)}
                    className="w-full cursor-pointer rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover active:scale-95"
                  >
                    + Keranjang
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {compareItems.length >= 2 && (
        <AiCompare
          key={compareItems.map((p) => p.id).join("-")}
          items={compareItems}
        />
      )}
    </main>
  );
}
