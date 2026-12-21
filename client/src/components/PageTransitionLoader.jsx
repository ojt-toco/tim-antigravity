import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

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
    <div
      aria-hidden="true"
      className="fixed top-0 right-0 left-0 z-[60] h-0.5 bg-zinc-200"
    >
      <div className="animate-page-progress h-full bg-zinc-900" />
    </div>
  );
}
