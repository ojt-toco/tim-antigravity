import { useEffect, useMemo, useState } from "react";
import { FaSearch, FaTimes } from "react-icons/fa";
import { getCategories, getProducts } from "../services/api";
import {
  enrichProductsWithPriceDrops,
  sortPriceDropsFirst,
} from "../services/priceDropService";
import PriceDropAlert from "../components/PriceDropAlert";
import ProductCard from "../components/ProductCard";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [onlyPriceDrops, setOnlyPriceDrops] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchData() {
      try {
        setLoading(true);
        setError("");
        const [productsData, categoriesData] = await Promise.all([
          getProducts(),
          getCategories(),
        ]);
        if (!active) return;
        setProducts(enrichProductsWithPriceDrops(productsData));
        setCategories(categoriesData);
      } catch (err) {
        if (!active) return;
        setError("Gagal memuat data produk. Silakan coba lagi.");
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchData();
    return () => {
      active = false;
    };
  }, []);

  const priceDropProducts = useMemo(
    () => sortPriceDropsFirst(products.filter((p) => p.hasPriceDrop)),
    [products]
  );

  const filteredProducts = useMemo(() => {
    let result = products;

    if (onlyPriceDrops) {
      result = result.filter((p) => p.hasPriceDrop);
    }

    if (selectedCategory !== "all") {
      result = result.filter((p) => p.category === selectedCategory);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating") {
      result = [...result].sort(
        (a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0)
      );
    } else {
      result = sortPriceDropsFirst(result);
    }

    return result;
  }, [products, selectedCategory, onlyPriceDrops, search, sortBy]);

  const hasActiveFilters =
    selectedCategory !== "all" || onlyPriceDrops || search.trim() !== "";

  const resetFilters = () => {
    setSelectedCategory("all");
    setOnlyPriceDrops(false);
    setSearch("");
    setSortBy("default");
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {!loading && <PriceDropAlert products={priceDropProducts} />}

      <section className="mb-5 flex flex-col justify-between gap-4 rounded-lg border border-brand-border bg-brand px-5 py-6 text-brand-ink sm:mb-6 sm:flex-row sm:items-end sm:px-8 sm:py-7">
        <div>
          <p className="text-xs font-semibold tracking-wider text-brand-ink-muted uppercase">
            Katalog pilihan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
            Temukan produk favoritmu
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-brand-ink-muted">
            Koleksi fashion, elektronik, dan aksesoris dengan pemantauan harga
            harian.
          </p>
        </div>

        {!loading && (
          <div className="flex items-center gap-4 text-xs text-brand-ink-muted tabular-nums">
            <div>
              <span className="block text-lg font-bold text-brand-ink">
                {products.length}
              </span>
              Total produk
            </div>
            <div className="h-8 w-px bg-brand-ink/20" />
            <div className="font-semibold text-red-700">
              <span className="block text-lg font-bold text-red-700">
                {priceDropProducts.length}
              </span>
              Turun harga
            </div>
          </div>
        )}
      </section>

      <section className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <FaSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk atau kategori..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pr-9 pl-9 text-sm text-zinc-800 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <FaTimes className="text-xs" />
            </button>
          )}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-700 outline-none focus:border-brand"
        >
          <option value="default">Urutkan: Default (diskon di atas)</option>
          <option value="price-asc">Harga: termurah</option>
          <option value="price-desc">Harga: termahal</option>
          <option value="rating">Rating tertinggi</option>
        </select>
      </section>

      <section className="mb-5 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:mb-6 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`shrink-0 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
            selectedCategory === "all" && !onlyPriceDrops
              ? "bg-brand text-brand-ink"
              : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50"
          }`}
        >
          Semua
        </button>

        {priceDropProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setOnlyPriceDrops((prev) => !prev)}
            className={`shrink-0 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              onlyPriceDrops
                ? "bg-rose-600 text-white"
                : "bg-rose-50 text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
            }`}
          >
            Turun harga ({priceDropProducts.length})
          </button>
        )}

        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              selectedCategory === cat
                ? "bg-brand text-brand-ink"
                : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </section>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-lg border border-zinc-200 bg-white p-4"
            >
              <div className="h-44 rounded-md bg-zinc-200" />
              <div className="mt-4 h-4 w-3/4 rounded bg-zinc-200" />
              <div className="mt-2 h-4 w-1/2 rounded bg-zinc-200" />
              <div className="mt-6 h-8 rounded bg-zinc-200" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-left">
          <p className="text-sm font-medium text-zinc-700">
            Tidak ada produk yang cocok dengan filter saat ini.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 cursor-pointer rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-brand-ink transition hover:bg-brand-hover"
            >
              Reset filter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
