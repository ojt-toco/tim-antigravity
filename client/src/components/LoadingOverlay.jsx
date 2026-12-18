export default function LoadingOverlay({
  isLoading = false,
  message = "Memproses permintaan...",
}) {
  if (!isLoading) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40"
    >
      <div className="flex flex-col items-start gap-3 rounded-lg border border-zinc-200 bg-white px-6 py-5 shadow-lg">
        <div className="h-7 w-7 animate-spin rounded-full border-3 border-zinc-200 border-t-zinc-900" />
        <p className="text-sm font-medium text-zinc-700">{message}</p>
      </div>
    </div>
  );
}
