import type { ReleaseStatus } from '../lib/types';
import { STATUS_STYLES } from '../lib/types';

export function StatusBadge({ status }: { status: string }) {
  const style =
    STATUS_STYLES[status as ReleaseStatus] ??
    'bg-zinc-500/15 text-zinc-300 border-zinc-500/30';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${style}`}
    >
      {status}
    </span>
  );
}
