import type { LucideIcon } from 'lucide-react';
import { Plus } from 'lucide-react';

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  hint: string;
  onAdd?: () => void;
};

export function EmptyState({ icon: Icon, title, hint, onAdd }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.05] text-zinc-500">
        <Icon size={22} />
      </span>
      <h3 className="mt-4 text-[15px] font-semibold text-zinc-200">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-zinc-500">{hint}</p>
      {onAdd && (
        <button
          onClick={onAdd}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-neutral-200 px-4 py-2 text-[13px] font-semibold text-neutral-950 transition-colors hover:bg-white"
        >
          <Plus size={15} /> Add a release
        </button>
      )}
    </div>
  );
}
