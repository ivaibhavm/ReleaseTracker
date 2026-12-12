import {
  CalendarClock,
  Check,
  Clock,
  Disc3,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchFreshReleases,
  matchToReleaseInput,
  searchExternalCatalog,
  type CatalogMatch,
} from '../lib/externalCatalog';
import type { Release, ReleaseInput } from '../lib/types';
import { CoverImage } from './CoverImage';
import { Modal } from './Modal';
import { SlowApiLoader } from './SlowApiLoader';

export type SyncState = {
  autoEnabled: boolean;
  includeGeneralUpcoming: boolean;
  lastSyncAt: number | null;
  lastSummary: string | null;
};

type ExternalCatalogModalProps = {
  releases: Release[];
  syncState: SyncState;
  syncing: boolean;
  syncError: string | null;
  nextSyncLabel: string;
  onToggleAuto: (enabled: boolean) => void;
  onToggleIncludeUpcoming: (enabled: boolean) => void;
  onRunSync: () => Promise<void>;
  onImport: (input: ReleaseInput) => Promise<string | null>;
  onClose: () => void;
};

export function ExternalCatalogModal({
  releases,
  syncState,
  syncing,
  syncError,
  nextSyncLabel,
  onToggleAuto,
  onToggleIncludeUpcoming,
  onRunSync,
  onImport,
  onClose,
}: ExternalCatalogModalProps) {
  const [tab, setTab] = useState<'fresh' | 'search' | 'timer'>('fresh');

  // Fresh & Upcoming feed state
  const [freshItems, setFreshItems] = useState<CatalogMatch[]>([]);
  const [freshLoading, setFreshLoading] = useState(false);
  const [freshError, setFreshError] = useState<string | null>(null);
  const [freshScope, setFreshScope] = useState<'all' | 'upcoming' | 'recent'>('upcoming');
  const [freshFilter, setFreshFilter] = useState('');

  // Search state
  const [titleQuery, setTitleQuery] = useState('');
  const [artistQuery, setArtistQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<CatalogMatch[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [importingId, setImportingId] = useState<string | null>(null);
  const [importedIds, setImportedIds] = useState<Record<string, boolean>>({});
  const [importError, setImportError] = useState<string | null>(null);

  const loadFresh = async (force = false) => {
    setFreshLoading(true);
    setFreshError(null);
    try {
      const items = await fetchFreshReleases(force);
      setFreshItems(items);
    } catch (err) {
      setFreshError(
        err instanceof Error ? err.message : 'Could not load external release feed.'
      );
    } finally {
      setFreshLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'fresh' && freshItems.length === 0 && !freshLoading && !freshError) {
      void loadFresh(false);
    }
  }, [tab, freshItems.length, freshLoading, freshError]);

  const upcomingCount = useMemo(
    () => freshItems.filter((item) => item.isUpcoming).length,
    [freshItems]
  );

  const filteredFresh = useMemo(() => {
    const q = freshFilter.trim().toLowerCase();
    return freshItems
      .filter((item) => {
        if (freshScope === 'upcoming' && !item.isUpcoming) return false;
        if (freshScope === 'recent' && item.isUpcoming) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.singers.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [freshFilter, freshItems, freshScope]);

  const isAlreadyInDb = (m: CatalogMatch) => {
    if (importedIds[m.id]) return true;
    const normTitle = m.title.trim().toLowerCase();
    return releases.some(
      (r) =>
        r.links.includes(m.sourceUrl) ||
        r.title.trim().toLowerCase() === normTitle
    );
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleQuery.trim() && !artistQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const matches = await searchExternalCatalog(titleQuery, artistQuery, 10);
      setResults(matches);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'External catalog search failed.'
      );
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async (match: CatalogMatch) => {
    setImportingId(match.id);
    setImportError(null);
    const err = await onImport(matchToReleaseInput(match));
    setImportingId(null);
    if (err) {
      setImportError(err);
    } else {
      setImportedIds((prev) => ({ ...prev, [match.id]: true }));
    }
  };

  const renderMatchList = (items: CatalogMatch[]) => (
    <div className="max-h-[44vh] space-y-2 overflow-y-auto pr-1">
      {items.map((m) => {
        const exists = isAlreadyInDb(m);
        const busy = importingId === m.id;
        return (
          <div
            key={m.id}
            className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5"
          >
            <CoverImage
              src={m.cover_image}
              alt={m.title}
              className="h-12 w-12 flex-shrink-0 rounded-lg"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-[13px] font-semibold text-zinc-100">
                  {m.title}
                </p>
                {m.isUpcoming && (
                  <span className="flex-shrink-0 rounded-full border border-blue-500/35 bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-medium text-blue-300">
                    Upcoming
                  </span>
                )}
              </div>
              <p className="truncate text-[12px] text-zinc-400">
                {m.singers || 'Unknown artist'} · {m.type} · {m.release_date}
              </p>
            </div>
            <a
              href={m.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
              title="View external source"
            >
              <ExternalLink size={14} />
            </a>
            <button
              type="button"
              disabled={exists || busy}
              onClick={() => void handleAdd(m)}
              className={`inline-flex flex-shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                exists
                  ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                  : 'bg-white text-black hover:bg-neutral-200 disabled:opacity-50'
              }`}
            >
              {busy ? (
                <Loader2 size={13} className="animate-spin" />
              ) : exists ? (
                <>
                  <Check size={13} /> In DB
                </>
              ) : (
                <>
                  <Plus size={13} /> Add
                </>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <Modal title="External Catalog & Auto-Sync" onClose={onClose} wide>
      <div className="mb-5 flex gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
        <button
          type="button"
          onClick={() => setTab('fresh')}
          className={`flex-1 rounded-md px-3 py-1.5 text-[13px] transition-colors ${
            tab === 'fresh'
              ? 'bg-white/10 font-medium text-zinc-100'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Fresh & Upcoming
        </button>
        <button
          type="button"
          onClick={() => setTab('search')}
          className={`flex-1 rounded-md px-3 py-1.5 text-[13px] transition-colors ${
            tab === 'search'
              ? 'bg-white/10 font-medium text-zinc-100'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Catalog Search
        </button>
        <button
          type="button"
          onClick={() => setTab('timer')}
          className={`flex-1 rounded-md px-3 py-1.5 text-[13px] transition-colors ${
            tab === 'timer'
              ? 'bg-white/10 font-medium text-zinc-100'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Daily Fetch Timer
        </button>
      </div>

      {importError && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
          {importError}
        </p>
      )}

      {tab === 'fresh' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
              {(
                [
                  { id: 'upcoming', label: `Upcoming${upcomingCount ? ` (${upcomingCount})` : ''}` },
                  { id: 'recent', label: 'Recent' },
                  { id: 'all', label: 'All (30d)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFreshScope(opt.id)}
                  className={`rounded-md px-2.5 py-1 text-[12px] transition-colors ${
                    freshScope === opt.id
                      ? 'bg-white/10 font-medium text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[180px] flex-1">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                value={freshFilter}
                onChange={(e) => setFreshFilter(e.target.value)}
                placeholder="Filter by song or singer…"
                className="w-full rounded-lg border border-neutral-800 bg-neutral-900/80 py-1.5 pl-8 pr-3 text-[12px] text-neutral-200 placeholder:text-neutral-500 outline-none focus:border-blue-500/50"
              />
            </div>

            <button
              type="button"
              disabled={freshLoading}
              onClick={() => void loadFresh(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[12px] text-zinc-300 transition-colors hover:bg-white/[0.08] disabled:opacity-50"
            >
              <RefreshCw size={13} className={freshLoading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {freshError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
              {freshError}
            </p>
          )}

          {freshLoading ? (
            <SlowApiLoader initialMessage="Fetching upcoming & recent releases from external API…" />
          ) : filteredFresh.length > 0 ? (
            renderMatchList(filteredFresh)
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-10 text-center">
              <CalendarClock size={22} className="mx-auto text-zinc-600" />
              <p className="mt-2 text-[13px] text-zinc-400">
                No releases match that filter in the 30-day external feed.
              </p>
            </div>
          )}
        </div>
      ) : tab === 'search' ? (
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
            <input
              value={titleQuery}
              onChange={(e) => setTitleQuery(e.target.value)}
              placeholder="Song / release title…"
              className="sm:col-span-2 rounded-lg border border-neutral-800 bg-neutral-900/80 px-3 py-2 text-[13px] text-neutral-200 placeholder:text-neutral-500 outline-none focus:border-blue-500/50"
            />
            <input
              value={artistQuery}
              onChange={(e) => setArtistQuery(e.target.value)}
              placeholder="Singer / artist name…"
              className="sm:col-span-2 rounded-lg border border-neutral-800 bg-neutral-900/80 px-3 py-2 text-[13px] text-neutral-200 placeholder:text-neutral-500 outline-none focus:border-blue-500/50"
            />
            <button
              type="submit"
              disabled={searching || (!titleQuery.trim() && !artistQuery.trim())}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px] font-semibold text-black transition-colors hover:bg-neutral-200 disabled:opacity-50"
            >
              {searching ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Search size={15} />
              )}
              Search
            </button>
          </form>

          {searchError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
              {searchError}
            </p>
          )}

          {searching ? (
            <SlowApiLoader initialMessage="Searching external catalog API…" />
          ) : results.length > 0 ? (
            renderMatchList(results)
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-10 text-center">
              <Disc3 size={22} className="mx-auto text-zinc-600" />
              <p className="mt-2 text-[13px] text-zinc-400">
                {hasSearched
                  ? 'No matching releases were returned by the external API.'
                  : 'Search by song title or singer name to import releases and cover art into your database.'}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div>
              <p className="text-[14px] font-semibold text-zinc-100">
                Daily Auto-Fetch (every 24h)
              </p>
              <p className="mt-0.5 text-[12px] text-zinc-400">
                Automatically enriches existing releases missing covers/links and pulls upcoming & recent releases for your tracked singers from the external API.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={syncState.autoEnabled}
              onClick={() => onToggleAuto(!syncState.autoEnabled)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border transition-colors ${
                syncState.autoEnabled
                  ? 'border-blue-500/50 bg-blue-500'
                  : 'border-white/15 bg-white/10'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-zinc-950 transition-transform ${
                  syncState.autoEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
            <div>
              <p className="text-[13px] font-medium text-zinc-200">
                Also import top upcoming releases
              </p>
              <p className="mt-0.5 text-[12px] text-zinc-500">
                Adds up to 5 upcoming releases per sync from the global feed even if the singer isn’t in your tracker yet.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={syncState.includeGeneralUpcoming}
              onClick={() =>
                onToggleIncludeUpcoming(!syncState.includeGeneralUpcoming)
              }
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border transition-colors ${
                syncState.includeGeneralUpcoming
                  ? 'border-blue-500/50 bg-blue-500'
                  : 'border-white/15 bg-white/10'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-zinc-950 transition-transform ${
                  syncState.includeGeneralUpcoming ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Last fetch
              </p>
              <p className="mt-1 text-[13px] text-zinc-200">
                {syncState.lastSyncAt
                  ? new Date(syncState.lastSyncAt).toLocaleString()
                  : 'Never run yet'}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Next scheduled fetch
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-zinc-200">
                <Clock size={13} className="text-blue-400" />
                {syncState.autoEnabled ? nextSyncLabel : 'Paused'}
              </p>
            </div>
          </div>

          {syncing && (
            <SlowApiLoader
              compact
              initialMessage="Syncing external release data with your database…"
            />
          )}

          {syncState.lastSummary && (
            <p className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-zinc-300">
              {syncState.lastSummary}
            </p>
          )}

          {syncError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
              {syncError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={syncing}
              onClick={() => void onRunSync()}
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-200 px-4 py-2 text-[13px] font-semibold text-neutral-950 transition-colors hover:bg-white disabled:opacity-50"
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Fetching from API…' : 'Fetch Now'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
