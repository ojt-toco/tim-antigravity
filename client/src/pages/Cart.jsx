import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { recordProductActivity } from "../services/historyService";
import { formatRupiah } from"../utils/formatCurrency"

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, clearCart, totalPrice } =
    useCart();
  const [checkedOut, setCheckedOut] = useState(false);

  const handleCheckout = () => {
    const purchasedItems = [...cart];
    clearCart();
    setCheckedOut(true);

    if (purchasedItems.length > 0) {
      Promise.allSettled(
        purchasedItems.map((item) =>
          recordProductActivity(item, "purchased", item.quantity || 1)
        )
      ).catch((err) => {
        console.error("Gagal mencatat riwayat pembelian:", err);
      });
    }
  };

  if (checkedOut) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-brand-border bg-white p-8 text-left">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-lg text-brand-ink">
            ✓
          </div>
          <h1 className="mt-4 text-2xl font-bold text-zinc-900">
            Pesanan berhasil!
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Terima kasih telah berbelanja di TOCO.ID. Pesananmu sedang
            diproses.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
          >
            Lanjut belanja
          </Link>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-left">
          <h1 className="text-xl font-bold text-zinc-900">
            Keranjang belanja kosong
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Belum ada produk yang ditambahkan ke keranjangmu.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
          >
            Mulai belanja
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-zinc-900">
        Keranjang belanja
      </h1>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {cart.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center"
            >
              <img
                src={item.image}
                alt={item.title}
                className="h-20 w-20 shrink-0 object-contain"
              />

              <div className="flex-1">
                <Link
                  to={`/product/${item.id}`}
                  className="line-clamp-1 font-semibold text-slate-800 hover:text-brand-link"
                >
                  {item.title}
                </Link>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  ${item.price.toFixed(2)}
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="flex items-center rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="cursor-pointer px-3 py-1.5 text-slate-600 hover:bg-slate-100"
                  >
                    -
                  </button>
                  <span className="min-w-8 text-center text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="cursor-pointer px-3 py-1.5 text-slate-600 hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  className="cursor-pointer text-xs font-medium text-red-600 hover:underline"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit rounded-lg border border-zinc-200 bg-white p-6">
          <h2 className="text-lg font-bold text-zinc-900">
            Ringkasan belanja
          </h2>

          <div className="mt-4 space-y-2 border-b border-zinc-100 pb-4 text-sm text-zinc-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-zinc-900 tabular-nums">
                {formatRupiah(totalPrice.toFixed(2))}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Ongkos kirim</span>
              <span className="font-semibold text-brand-link">Gratis</span>
            </div>
          </div>

          <div className="mt-4 flex justify-between text-base font-bold text-zinc-900 tabular-nums">
            <span>Total</span>
            <span>${totalPrice.toFixed(2)}</span>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            className="mt-6 w-full cursor-pointer rounded-lg bg-brand py-3 text-sm font-semibold text-brand-ink transition hover:bg-brand-hover active:scale-95"
          >
            Checkout sekarang
          </button>
        </aside>
      </div>
    </main>
  );
}
