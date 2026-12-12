import { Plus, RefreshCw } from 'lucide-react';

type HeaderProps = {
  onNavigate: (view: string) => void;
  onAdd: () => void;
  onOpenSync: () => void;
  syncing: boolean;
  autoSyncEnabled: boolean;
  nextSyncLabel: string;
};

export function Header({
  onNavigate,
  onAdd,
  onOpenSync,
  syncing,
  autoSyncEnabled,
  nextSyncLabel,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-black/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-3 text-left"
        >
          <img
            src="/moon-devs-logo.png"
            alt="The Moon Devs logo"
            className="h-8 w-8 flex-shrink-0 object-contain"
          />
          <span className="leading-tight">
            <span className="block font-display text-[13px] font-medium uppercase tracking-[0.22em] text-white">
              Release Tracker
            </span>
            <span className="hidden text-[11px] font-light tracking-wide text-neutral-400 sm:block">
              by The Moon Devs
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenSync}
            title={
              autoSyncEnabled
                ? `External catalog daily fetch active (${nextSyncLabel})`
                : 'External catalog sync & search'
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950/80 px-3 text-[13px] font-medium text-neutral-200 transition-colors hover:border-neutral-600 hover:bg-[#414a4c]/35 hover:text-white"
          >
            <RefreshCw
              size={14}
              className={syncing ? 'animate-spin text-neutral-200' : 'text-neutral-400'}
            />
            <span className="hidden sm:inline">Catalog API</span>
            {autoSyncEnabled && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-neutral-500"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            onClick={onAdd}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-200 px-3.5 text-[13px] font-semibold text-neutral-950 transition-colors hover:bg-white"
          >
            <Plus className="h-4 w-4" size={16} />
            <span className="hidden sm:inline">Add Release</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>
    </header>
  );
}
