import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Filter,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  PLATFORMS,
  RELEASE_STATUSES,
  RELEASE_TYPES,
  type LayoutMode,
  type SortOption,
  type ViewFilter,
} from '../lib/types';

export type FilterState = {
  status: string;
  type: string;
  platform: string;
  dateFrom: string;
  dateTo: string;
};

export const EMPTY_FILTERS: FilterState = {
  status: '',
  type: '',
  platform: '',
  dateFrom: '',
  dateTo: '',
};

type ToolbarProps = {
  view: ViewFilter | 'archived';
  onViewChange: (v: ViewFilter | 'archived') => void;
  search: string;
  onSearchChange: (s: string) => void;
  filters: FilterState;
  onFiltersChange: (f: FilterState) => void;
  sort: SortOption;
  onSortChange: (s: SortOption) => void;
  layout: LayoutMode;
  onLayoutChange: (l: LayoutMode) => void;
};

const VIEW_TABS: { id: ViewFilter | 'archived'; label: string }[] = [
  { id: 'all', label: 'All Releases' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'released', label: 'Released' },
  { id: 'archived', label: 'Archive' },
];

const SORT_OPTIONS: { value: SortOption; label: string; hint: string }[] = [
  {
    value: 'date-desc',
    label: 'Newest release',
    hint: 'Latest release date first',
  },
  {
    value: 'date-asc',
    label: 'Oldest release',
    hint: 'Earliest release date first',
  },
  {
    value: 'title-asc',
    label: 'Name (A–Z)',
    hint: 'Alphabetical by song title',
  },
];

const selectCls =
  'h-9 w-full appearance-none rounded-lg border border-neutral-800 bg-neutral-900/80 pl-3 pr-8 text-[13px] text-neutral-200 outline-none transition-colors hover:border-neutral-700 focus:border-neutral-500 [color-scheme:dark]';

const dateInputCls =
  'h-9 w-full rounded-lg border border-neutral-800 bg-neutral-900/80 px-2.5 text-[12px] text-neutral-200 outline-none transition-colors hover:border-neutral-700 focus:border-neutral-500 [color-scheme:dark]';

export function Toolbar({
  view,
  onViewChange,
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  layout,
  onLayoutChange,
}: ToolbarProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [closing, setClosing] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sortClosing, setSortClosing] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);
  const sortBtnRef = useRef<HTMLButtonElement>(null);

  const activeFilterCount = [
    filters.status,
    filters.type,
    filters.platform,
    filters.dateFrom,
    filters.dateTo,
  ].filter(Boolean).length;

  const hasFilters =
    activeFilterCount > 0 || search.trim() !== '' || view !== 'all';

  const close = () => {
    setClosing(true);
    window.setTimeout(() => {
      setShowFilters(false);
      setClosing(false);
    }, 130);
  };

  const closeSort = () => {
    setSortClosing(true);
    window.setTimeout(() => {
      setSortOpen(false);
      setSortClosing(false);
    }, 130);
  };

  useEffect(() => {
    if (!showFilters || closing) return;
    const onDown = (e: MouseEvent) => {
      if (
        popRef.current &&
        !popRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        close();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [showFilters, closing]);

  useEffect(() => {
    if (!sortOpen || sortClosing) return;
    const onDown = (e: MouseEvent) => {
      if (
        sortRef.current &&
        !sortRef.current.contains(e.target as Node) &&
        sortBtnRef.current &&
        !sortBtnRef.current.contains(e.target as Node)
      ) {
        closeSort();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSort();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [sortOpen, sortClosing]);

  const activeSort =
    SORT_OPTIONS.find((opt) => opt.value === sort) ?? SORT_OPTIONS[0];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex h-9 items-center rounded-lg border border-zinc-800 bg-zinc-900/60 p-0.5">
          {VIEW_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => onViewChange(t.id)}
              className={`h-full rounded-md px-3 text-[13px] transition-all ${
                view === t.id
                  ? 'bg-zinc-800 font-medium text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-0 flex-1 sm:max-w-xs sm:flex-none sm:min-w-[220px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            size={16}
          />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search title, singer, type, platform…"
            className="h-9 w-full rounded-lg border border-neutral-800 bg-neutral-900/70 pl-9 pr-3 text-[13px] text-neutral-200 placeholder:text-neutral-500 outline-none transition-colors hover:border-neutral-700 focus:border-neutral-500"
          />
        </div>

        <div className="relative">
          <button
            ref={btnRef}
            onClick={() => {
              if (showFilters && !closing) close();
              else if (!showFilters) setShowFilters(true);
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] transition-colors ${
              showFilters || activeFilterCount > 0
                ? 'border-neutral-600 bg-neutral-800 text-neutral-100'
                : 'border-neutral-800 bg-neutral-900/70 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-800/70'
            }`}
          >
            <SlidersHorizontal size={15} />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-neutral-200 px-1.5 text-[11px] font-semibold text-black">
                {activeFilterCount}
              </span>
            )}
          </button>

          {showFilters && (
            <div className="absolute left-0 top-full z-30 mt-1.5 sm:left-1/2 sm:-translate-x-1/2">
              <div
                ref={popRef}
                className={`origin-top w-72 rounded-xl border border-zinc-800 bg-zinc-950/95 shadow-2xl shadow-black/70 backdrop-blur-md ${
                  closing
                    ? 'animate-[popover-out_130ms_cubic-bezier(0.4,0,1,1)_forwards]'
                    : 'animate-[popover-in_170ms_cubic-bezier(0.16,1,0.3,1)]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-zinc-800/80 px-3.5 py-2.5">
                  <span className="text-[12px] font-semibold tracking-tight text-zinc-200">
                    Filter releases
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onFiltersChange(EMPTY_FILTERS)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 transition-colors hover:text-zinc-100"
                    >
                      <X size={12} /> Clear ({activeFilterCount})
                    </button>
                  )}
                </div>

                <div className="space-y-3 p-3.5">
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                      Status
                    </span>
                    <div className="relative">
                      <select
                        value={filters.status}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, status: e.target.value })
                        }
                        className={selectCls}
                      >
                        <option value="">All statuses</option>
                        {RELEASE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                      Release type
                    </span>
                    <div className="relative">
                      <select
                        value={filters.type}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, type: e.target.value })
                        }
                        className={selectCls}
                      >
                        <option value="">All types</option>
                        {RELEASE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                      Platform
                    </span>
                    <div className="relative">
                      <select
                        value={filters.platform}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, platform: e.target.value })
                        }
                        className={selectCls}
                      >
                        <option value="">All platforms</option>
                        {PLATFORMS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                    </div>
                  </label>

                  <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                        From date
                      </span>
                      <input
                        type="date"
                        value={filters.dateFrom}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, dateFrom: e.target.value })
                        }
                        className={dateInputCls}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-medium text-zinc-400">
                        To date
                      </span>
                      <input
                        type="date"
                        value={filters.dateTo}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, dateTo: e.target.value })
                        }
                        className={dateInputCls}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-neutral-800/80 px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={close}
                    className="h-8 w-full rounded-lg bg-neutral-200 px-3 text-[12px] font-semibold text-neutral-950 transition-colors hover:bg-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            ref={sortBtnRef}
            type="button"
            onClick={() => {
              if (sortOpen && !sortClosing) closeSort();
              else if (!sortOpen) setSortOpen(true);
            }}
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            aria-label="Sort releases"
            className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] outline-none transition-colors ${
              sortOpen
                ? 'border-neutral-600 bg-neutral-900 text-white'
                : 'border-neutral-800 bg-neutral-900/70 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-800/70 hover:text-white'
            }`}
          >
            <ArrowUpDown size={14} className="text-zinc-400" />
            <span className="text-zinc-500">Sort:</span>
            <span className="font-medium text-zinc-100">{activeSort.label}</span>
            <ChevronDown
              size={14}
              className={`text-zinc-400 transition-transform duration-150 ${
                sortOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {sortOpen && (
            <div className="absolute left-0 top-full z-30 mt-1.5 sm:left-1/2 sm:-translate-x-1/2">
              <div
                ref={sortRef}
                role="listbox"
                aria-label="Sort options"
                className={`origin-top w-56 rounded-xl border border-zinc-800 bg-zinc-950/95 p-1 shadow-2xl shadow-black/70 backdrop-blur-md ${
                  sortClosing
                    ? 'animate-[popover-out_130ms_cubic-bezier(0.4,0,1,1)_forwards]'
                    : 'animate-[popover-in_170ms_cubic-bezier(0.16,1,0.3,1)]'
                }`}
              >
                <p className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  Sort by
                </p>
                <div className="space-y-0.5">
                  {SORT_OPTIONS.map((opt) => {
                    const selected = sort === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onSortChange(opt.value);
                          closeSort();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          selected
                            ? 'bg-zinc-800/90 text-zinc-100'
                            : 'text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium leading-tight">
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {opt.hint}
                          </p>
                        </div>
                        {selected && (
                          <Check size={14} className="flex-shrink-0 text-blue-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          className="ml-auto inline-flex h-9 items-center rounded-lg border border-zinc-800 bg-zinc-900/60 p-0.5"
          role="group"
          aria-label="View layout"
        >
          <button
            type="button"
            onClick={() => onLayoutChange('list')}
            title="Horizontal list view"
            aria-label="Horizontal list view"
            className={`inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-[12px] transition-all ${
              layout === 'list'
                ? 'bg-zinc-800 font-medium text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <List size={14} />
            <span className="hidden sm:inline">List</span>
          </button>
          <button
            type="button"
            onClick={() => onLayoutChange('grid')}
            title="Card grid view"
            aria-label="Card grid view"
            className={`inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-[12px] transition-all ${
              layout === 'grid'
                ? 'bg-zinc-800 font-medium text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <LayoutGrid size={14} />
            <span className="hidden sm:inline">Cards</span>
          </button>
        </div>
      </div>

      {hasFilters && (
        <button
          onClick={() => {
            onSearchChange('');
            onFiltersChange(EMPTY_FILTERS);
            onViewChange('all');
          }}
          className="inline-flex items-center gap-1 text-[12px] text-zinc-500 transition-colors hover:text-zinc-300"
        >
          <Filter size={13} /> Reset all filters
        </button>
      )}
    </div>
  );
}
