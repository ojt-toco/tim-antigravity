export default function LoadingOverlay({
  isLoading = false,
  message = "Menyiapkan halaman...",
}) {
  if (!isLoading) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAFAF9]/80 px-4"
    >
      <div className="w-full max-w-xs rounded-lg border border-zinc-200 bg-white p-5 shadow-lg">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold tracking-tight text-white">
            AS
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-zinc-900">
              {message}
            </p>
            <p className="text-xs text-zinc-500">Antigravity Shop</p>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
          <div className="animate-page-progress h-full rounded-full bg-zinc-900" />
        </div>
      </div>
    </div>
  );
}
