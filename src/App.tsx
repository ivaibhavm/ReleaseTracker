import { Loader2, CalendarX2, Inbox, SearchX, Plus, Archive } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { StatsCards } from './components/StatsCards';
import { Toolbar, EMPTY_FILTERS, type FilterState } from './components/Toolbar';
import { ReleaseCard } from './components/ReleaseCard';
import { ReleaseListRow } from './components/ReleaseListRow';
import { UpcomingBoard } from './components/UpcomingBoard';
import { ReleaseForm, type ReleaseFormValues } from './components/ReleaseForm';
import { DetailsModal } from './components/DetailsModal';
import { DeleteModal } from './components/DeleteModal';
import { EmptyState } from './components/EmptyState';
import { ExternalCatalogModal, type SyncState } from './components/ExternalCatalogModal';
import { useReleases } from './lib/useReleases';
import { isUpcoming, isOverdue } from './lib/dateUtils';
import {
  buildEnrichPatch,
  fetchFreshReleases,
  matchToReleaseInput,
  searchExternalCatalog,
} from './lib/externalCatalog';
import type { LayoutMode, Release, SortOption, ViewFilter } from './lib/types';

type ModalState =
  | { kind: 'none' }
  | { kind: 'create' }
  | { kind: 'edit'; release: Release }
  | { kind: 'details'; release: Release }
  | { kind: 'delete'; release: Release }
  | { kind: 'sync' };

const LAYOUT_STORAGE_KEY = 'releasedesk_layout_v1';
const SYNC_STORAGE_KEY = 'releasedesk_catalog_sync_v1';
const DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;

function loadStoredLayout(): LayoutMode {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    return raw === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

function loadSyncState(): SyncState {
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY);
    if (!raw) {
      return {
        autoEnabled: true,
        includeGeneralUpcoming: false,
        lastSyncAt: null,
        lastSummary: null,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SyncState>;
    return {
      autoEnabled: parsed.autoEnabled ?? true,
      includeGeneralUpcoming: parsed.includeGeneralUpcoming ?? false,
      lastSyncAt: typeof parsed.lastSyncAt === 'number' ? parsed.lastSyncAt : null,
      lastSummary: typeof parsed.lastSummary === 'string' ? parsed.lastSummary : null,
    };
  } catch {
    return {
      autoEnabled: true,
      includeGeneralUpcoming: false,
      lastSyncAt: null,
      lastSummary: null,
    };
  }
}

function formatDuration(ms: number): string {
  if (ms <= 0) return 'Due now';
  const totalMinutes = Math.ceil(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours <= 0) return `in ${mins}m`;
  return `in ${hours}h ${mins}m`;
}

export default function App() {
  const { releases, loading, error, refresh, createRelease, updateRelease, deleteRelease } =
    useReleases();

  const [view, setView] = useState<ViewFilter | 'archived'>('all');
  const [layout, setLayout] = useState<LayoutMode>(loadStoredLayout);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortOption>('title-asc');
  const [modal, setModal] = useState<ModalState>({ kind: 'none' });
  const [deleting, setDeleting] = useState(false);

  const [syncState, setSyncState] = useState<SyncState>(loadSyncState);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const autoAttemptedRef = useRef(false);

  const handleLayoutChange = (next: LayoutMode) => {
    setLayout(next);
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const persistSyncState = useCallback((next: SyncState) => {
    setSyncState(next);
    try {
      localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const runCatalogSync = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncError(null);

    let enrichedCount = 0;
    let addedCount = 0;
    const errors: string[] = [];

    const active = releases.filter((r) => !r.archived);
    const knownKeys = new Set(
      releases.map((r) =>
        `${r.title.trim().toLowerCase()}::${(r.singers ?? '').trim().toLowerCase()}`
      )
    );
    const knownLinks = new Set(releases.flatMap((r) => r.links));

    // 1. Fetch fresh & upcoming releases from the external feed (past 30d + future 30d)
    let freshFeed = [] as Awaited<ReturnType<typeof fetchFreshReleases>>;
    try {
      freshFeed = await fetchFreshReleases(true);
    } catch (err) {
      errors.push(
        err instanceof Error ? err.message : 'External release feed unavailable.'
      );
    }

    // 2. Import upcoming & recent releases matching tracked singers from the feed
    const trackedArtists = Array.from(
      new Set(
        active
          .flatMap((r) => (r.singers ?? '').split(/,|&|\bfeat\.?\b/i))
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      )
    );

    if (freshFeed.length > 0 && trackedArtists.length > 0) {
      const artistMatches = freshFeed
        .filter((item) => {
          const singerLower = item.singers.toLowerCase();
          return trackedArtists.some((a) => singerLower.includes(a));
        })
        .slice(0, 12);

      for (const match of artistMatches) {
        const key = `${match.title.trim().toLowerCase()}::${match.singers.trim().toLowerCase()}`;
        if (knownKeys.has(key) || knownLinks.has(match.sourceUrl)) continue;
        const err = await createRelease(matchToReleaseInput(match));
        if (!err) {
          knownKeys.add(key);
          knownLinks.add(match.sourceUrl);
          addedCount++;
        }
      }
    }

    // 3. Optionally import top upcoming releases from the global feed
    if (freshFeed.length > 0 && syncState.includeGeneralUpcoming) {
      const topUpcoming = freshFeed.filter((item) => item.isUpcoming).slice(0, 5);
      for (const match of topUpcoming) {
        const key = `${match.title.trim().toLowerCase()}::${match.singers.trim().toLowerCase()}`;
        if (knownKeys.has(key) || knownLinks.has(match.sourceUrl)) continue;
        const err = await createRelease(matchToReleaseInput(match));
        if (!err) {
          knownKeys.add(key);
          knownLinks.add(match.sourceUrl);
          addedCount++;
        }
      }
    }

    // 4. Enrich existing releases missing cover art or external links
    const needsEnrich = active.filter(
      (r) => !r.cover_image || r.links.length === 0
    );
    for (const rel of needsEnrich.slice(0, 5)) {
      const titleLower = rel.title.trim().toLowerCase();
      const singerLower = (rel.singers ?? '').trim().toLowerCase();
      let bestMatch = freshFeed.find(
        (m) =>
          m.title.trim().toLowerCase() === titleLower &&
          (!singerLower || m.singers.toLowerCase().includes(singerLower))
      );

      if (!bestMatch) {
        try {
          const found = await searchExternalCatalog(rel.title, rel.singers ?? undefined, 2);
          bestMatch = found.find((m) => m.cover_image) ?? found[0];
        } catch {
          // Non-fatal if fallback catalog is busy
        }
      }

      if (bestMatch) {
        const patch = buildEnrichPatch(rel, bestMatch);
        if (patch) {
          const err = await updateRelease(rel.id, {
            title: rel.title,
            description: patch.description ?? rel.description,
            type: rel.type,
            cover_image: patch.cover_image ?? rel.cover_image,
            release_date: rel.release_date,
            published_at: rel.published_at,
            status: rel.status,
            platforms: rel.platforms,
            links: patch.links ?? rel.links,
            singers: patch.singers ?? rel.singers ?? null,
            notes: rel.notes,
            archived: rel.archived,
          });
          if (!err) enrichedCount++;
        }
      }
    }

    const finishedAt = Date.now();
    setNowMs(finishedAt);
    if (errors.length > 0 && freshFeed.length === 0) {
      setSyncError(errors[0]);
      persistSyncState({
        ...syncState,
        lastSyncAt: finishedAt,
        lastSummary: `Sync incomplete — ${errors[0]}`,
      });
    } else {
      persistSyncState({
        ...syncState,
        lastSyncAt: finishedAt,
        lastSummary: `Synced from external API: ${enrichedCount} updated, ${addedCount} new ${addedCount === 1 ? 'release' : 'releases'} added.`,
      });
    }
    setSyncing(false);
  }, [createRelease, persistSyncState, releases, syncState, syncing, updateRelease]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (loading || syncing || !syncState.autoEnabled || releases.length === 0) return;
    const due =
      syncState.lastSyncAt === null ||
      nowMs - syncState.lastSyncAt >= DAILY_INTERVAL_MS;
    if (due && !autoAttemptedRef.current) {
      autoAttemptedRef.current = true;
      void runCatalogSync();
    }
  }, [loading, nowMs, releases.length, runCatalogSync, syncState.autoEnabled, syncState.lastSyncAt, syncing]);

  const nextSyncLabel = useMemo(() => {
    if (!syncState.autoEnabled) return 'Paused';
    if (syncState.lastSyncAt === null) return 'Pending first fetch';
    const remaining = syncState.lastSyncAt + DAILY_INTERVAL_MS - nowMs;
    return formatDuration(remaining);
  }, [nowMs, syncState.autoEnabled, syncState.lastSyncAt]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = releases.filter((r) => {
      if (view === 'archived') return r.archived;
      if (r.archived) return false;
      if (view === 'upcoming') return isUpcoming(r);
      if (view === 'released') return r.status === 'Released';
      return true;
    });

    if (filters.status) list = list.filter((r) => r.status === filters.status);
    if (filters.type)
      list = list.filter((r) =>
        r.type.toLowerCase() === filters.type.toLowerCase()
      );
    if (filters.platform)
      list = list.filter((r) =>
        r.platforms.some(
          (p) => p.toLowerCase() === filters.platform.toLowerCase()
        )
      );
    if (filters.dateFrom)
      list = list.filter((r) => r.release_date >= filters.dateFrom);
    if (filters.dateTo)
      list = list.filter((r) => r.release_date <= filters.dateTo);

    if (q) {
      list = list.filter((r) =>
        [r.title, r.singers ?? '', r.type, r.platforms.join(' ')]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }

    const sorted = [...list];
    switch (sort) {
      case 'date-asc':
        sorted.sort((a, b) => a.release_date.localeCompare(b.release_date));
        break;
      case 'date-desc':
        sorted.sort((a, b) => b.release_date.localeCompare(a.release_date));
        break;
      case 'title-asc':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }
    return sorted;
  }, [releases, view, search, filters, sort]);

  const overdueCount = useMemo(
    () => releases.filter((r) => !r.archived && isOverdue(r)).length,
    [releases]
  );

  const activeView: ViewFilter | 'archived' = view;

  const emptyCopy = (() => {
    if (activeView === 'archived')
      return {
        icon: Archive,
        title: 'No archived releases',
        hint: 'Archived releases are kept here, out of the active dashboard.',
      };
    if (activeView === 'released')
      return {
        icon: Inbox,
        title: 'Nothing released yet',
        hint: 'Releases marked as Released will appear here, newest first.',
      };
    if (activeView === 'upcoming')
      return {
        icon: CalendarX2,
        title: 'No upcoming releases',
        hint: 'Projects that have not been published yet will show up here.',
      };
    return {
      icon: Inbox,
      title: 'No releases yet',
      hint: 'Start tracking your studio pipeline by adding your first release.',
    };
  })();

  const handleSave = async (values: ReleaseFormValues) => {
    if (modal.kind === 'edit') {
      return updateRelease(modal.release.id, values);
    }
    return createRelease(values);
  };

  const confirmDelete = async () => {
    if (modal.kind !== 'delete') return;
    setDeleting(true);
    const err = await deleteRelease(modal.release.id);
    setDeleting(false);
    if (!err) setModal({ kind: 'none' });
  };

  const handleArchive = async (release: Release) => {
    await updateRelease(release.id, {
      title: release.title,
      description: release.description,
      type: release.type,
      cover_image: release.cover_image,
      release_date: release.release_date,
      published_at: release.published_at,
      status: release.status,
      platforms: release.platforms,
      links: release.links,
      singers: release.singers ?? null,
      notes: release.notes,
      archived: !release.archived,
    });
  };

  const navigate = (v: string) => {
    if (v === 'dashboard') {
      setView('all');
      setSearch('');
      setFilters(EMPTY_FILTERS);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setView(v as ViewFilter | 'archived');
    if (v === 'released') setSort('date-desc');
    else if (v === 'upcoming') setSort('date-asc');
  };

  return (
    <div className="min-h-screen bg-black font-sans text-neutral-200 antialiased">
      <Header
        onNavigate={navigate}
        onAdd={() => setModal({ kind: 'create' })}
        onOpenSync={() => setModal({ kind: 'sync' })}
        syncing={syncing}
        autoSyncEnabled={syncState.autoEnabled}
        nextSyncLabel={nextSyncLabel}
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 sm:py-5">
        <section aria-label="Overview">
          <StatsCards releases={releases} onSelect={(v) => setView(v)} />
        </section>

        {overdueCount > 0 && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-300">
            <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-400" />
            {overdueCount} {overdueCount === 1 ? 'release has' : 'releases have'} a
            past release date but {overdueCount === 1 ? 'has' : 'have'} not been
            published yet.
          </div>
        )}

        <section className="mt-6" aria-label="Releases">
          <Toolbar
            view={activeView}
            onViewChange={setView}
            search={search}
            onSearchChange={setSearch}
            filters={filters}
            onFiltersChange={setFilters}
            sort={sort}
            onSortChange={setSort}
            layout={layout}
            onLayoutChange={handleLayoutChange}
          />

          {loading ? (
            <div className="flex items-center justify-center py-24 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : error ? (
            <div className="mt-6 rounded-xl border border-red-500/25 bg-red-500/[0.08] px-4 py-6 text-center">
              <p className="text-[14px] text-red-300">{error}</p>
              <button
                onClick={() => void refresh()}
                className="mt-3 rounded-lg border border-white/10 px-4 py-2 text-[13px] text-zinc-200 transition-colors hover:bg-white/[0.06]"
              >
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            search.trim() || Object.values(filters).some(Boolean) ? (
              <div className="mt-6">
                <EmptyState
                  icon={SearchX}
                  title="No results"
                  hint="No releases match your search and filters. Try adjusting or resetting them."
                />
              </div>
            ) : (
              <div className="mt-6">
                <EmptyState
                  icon={emptyCopy.icon}
                  title={emptyCopy.title}
                  hint={emptyCopy.hint}
                  onAdd={activeView === 'all' ? () => setModal({ kind: 'create' }) : undefined}
                />
              </div>
            )
          ) : activeView === 'upcoming' ? (
            <div className="mt-6">
              <UpcomingBoard
                releases={filtered}
                layout={layout}
                onOpen={(rel) => setModal({ kind: 'details', release: rel })}
                onEdit={(rel) => setModal({ kind: 'edit', release: rel })}
                onDelete={(rel) => setModal({ kind: 'delete', release: rel })}
                onArchive={handleArchive}
              />
            </div>
          ) : layout === 'list' ? (
            <div className="mt-6 space-y-2">
              {filtered.map((r) => (
                <ReleaseListRow
                  key={r.id}
                  release={r}
                  onOpen={(rel) => setModal({ kind: 'details', release: rel })}
                  onEdit={(rel) => setModal({ kind: 'edit', release: rel })}
                  onDelete={(rel) => setModal({ kind: 'delete', release: rel })}
                  onArchive={handleArchive}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((r) => (
                <ReleaseCard
                  key={r.id}
                  release={r}
                  onOpen={(rel) => setModal({ kind: 'details', release: rel })}
                  onEdit={(rel) => setModal({ kind: 'edit', release: rel })}
                  onDelete={(rel) => setModal({ kind: 'delete', release: rel })}
                  onArchive={handleArchive}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {modal.kind === 'create' && (
        <ReleaseForm
          onSave={handleSave}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'edit' && (
        <ReleaseForm
          initial={modal.release}
          onSave={handleSave}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'details' && (
        <DetailsModal
          release={modal.release}
          onClose={() => setModal({ kind: 'none' })}
          onEdit={(rel) => setModal({ kind: 'edit', release: rel })}
          onDelete={(rel) => setModal({ kind: 'delete', release: rel })}
        />
      )}
      {modal.kind === 'delete' && (
        <DeleteModal
          release={modal.release}
          deleting={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'sync' && (
        <ExternalCatalogModal
          releases={releases}
          syncState={syncState}
          syncing={syncing}
          syncError={syncError}
          nextSyncLabel={nextSyncLabel}
          onToggleAuto={(enabled) => {
            autoAttemptedRef.current = false;
            persistSyncState({ ...syncState, autoEnabled: enabled });
          }}
          onToggleIncludeUpcoming={(enabled) =>
            persistSyncState({ ...syncState, includeGeneralUpcoming: enabled })
          }
          onRunSync={runCatalogSync}
          onImport={createRelease}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}

      {/* Floating add button for mobile */}
      <button
        onClick={() => setModal({ kind: 'create' })}
        className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-200 text-neutral-950 transition-colors hover:bg-white sm:hidden"
        aria-label="Add release"
      >
        <Plus size={22} />
      </button>
    </div>
  );
}
