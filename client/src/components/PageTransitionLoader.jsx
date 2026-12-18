import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import LoadingOverlay from "./LoadingOverlay";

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
    }, 280);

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
        <div className="h-full w-2/3 animate-pulse bg-zinc-900" />
      </div>
      <LoadingOverlay isLoading message="Memuat halaman..." />
    </>
  );
}
