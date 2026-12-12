import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

type SlowApiLoaderProps = {
  initialMessage?: string;
  compact?: boolean;
};

export function SlowApiLoader({
  initialMessage = 'Fetching data from external API…',
  compact = false,
}: SlowApiLoaderProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  const seconds = Math.floor(elapsedMs / 1000);
  const isVerySlow = elapsedMs >= 8000;
  const isSlow = elapsedMs >= 3500;

  const message = isVerySlow
    ? 'Sorry for the wait — the external API is taking longer than usual to respond. Still trying…'
    : isSlow
      ? 'Sorry, this is taking more time than expected. Still waiting on the external source…'
      : initialMessage;

  if (compact) {
    return (
      <div
        className={`mt-2 flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px] ${
          isSlow
            ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
            : 'border-white/10 bg-white/[0.03] text-zinc-300'
        }`}
      >
        <Loader2 size={13} className="flex-shrink-0 animate-spin text-blue-400" />
        <span className="flex-1">{message}</span>
        {seconds >= 2 && (
          <span className="flex-shrink-0 tabular-nums text-[11px] text-zinc-400">
            {seconds}s
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border px-4 py-10 text-center transition-colors ${
        isSlow
          ? 'border-amber-500/25 bg-amber-500/[0.06]'
          : 'border-white/[0.08] bg-white/[0.02]'
      }`}
    >
      <Loader2 size={22} className="animate-spin text-blue-400" />
      <p
        className={`mt-3 max-w-md text-[13px] ${
          isSlow ? 'text-amber-200' : 'text-zinc-300'
        }`}
      >
        {message}
      </p>
      {isSlow && (
        <p className="mt-1 text-[11px] tabular-nums text-zinc-500">
          Waiting ({seconds}s elapsed)
        </p>
      )}
    </div>
  );
}
