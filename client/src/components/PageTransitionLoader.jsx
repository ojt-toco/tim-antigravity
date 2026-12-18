import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import LoadingOverlay from "./LoadingOverlay";

function getRouteLoadingMessage(pathname) {
  if (pathname === "/") return "Menyiapkan katalog produk...";
  if (pathname.startsWith("/product/")) return "Menyiapkan detail produk...";
  if (pathname.startsWith("/paket")) return "Menyiapkan paket budget...";
  if (pathname.startsWith("/compare")) return "Membuka perbandingan produk...";
  if (pathname.startsWith("/cart")) return "Membuka keranjang belanja...";
  if (pathname.startsWith("/riwayat")) return "Membuka riwayat belanja...";
  if (pathname.startsWith("/papan-dicari")) return "Membuka papan dicari...";
  if (pathname.startsWith("/login")) return "Membuka halaman masuk...";
  if (pathname.startsWith("/register")) return "Membuka halaman daftar...";
  if (pathname.startsWith("/akun")) return "Membuka profil akun...";
  return "Menyiapkan halaman...";
}

export default function PageTransitionLoader() {
  const { pathname } = useLocation();
  const isFirstRender = useRef(true);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return undefined;
    }

    const startTimer = setTimeout(() => {
      setIsTransitioning(true);
    }, 0);

    const endTimer = setTimeout(() => {
      setIsTransitioning(false);
    }, 320);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(endTimer);
    };
  }, [pathname]);

  if (!isTransitioning) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 right-0 left-0 z-[60] h-0.5 bg-zinc-200"
      >
        <div className="animate-page-progress h-full bg-zinc-900" />
      </div>
      <LoadingOverlay isLoading message={getRouteLoadingMessage(pathname)} />
    </>
  );
}
