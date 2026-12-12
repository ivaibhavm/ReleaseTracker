import type { Release } from '../lib/types';

type StatsCardsProps = {
  releases: Release[];
  onSelect: (view: 'all' | 'upcoming' | 'released') => void;
};

type Stat = {
  label: string;
  value: number;
  hint: string;
  view: 'all' | 'upcoming' | 'released';
};

export function StatsCards({ releases, onSelect }: StatsCardsProps) {
  const total = releases.filter((r) => !r.archived).length;
  const upcoming = releases.filter(
    (r) => !r.archived && r.status !== 'Released'
  ).length;
  const released = releases.filter(
    (r) => !r.archived && r.status === 'Released'
  ).length;

  const stats: Stat[] = [
    {
      label: 'Total Releases',
      value: total,
      hint: 'Everything in the pipeline',
      view: 'all',
    },
    {
      label: 'Upcoming',
      value: upcoming,
      hint: 'Not yet published',
      view: 'upcoming',
    },
    {
      label: 'Released',
      value: released,
      hint: 'Published to the world',
      view: 'released',
    },
  ];

  return (
    <section aria-label="Release statistics">
      <div className="grid grid-cols-3 divide-x divide-white/[0.1] ">
        {stats.map((s) => (
          <button
            key={s.label}
            onClick={() => onSelect(s.view)}
            title={s.hint}
            className="flex items-baseline justify-center gap-2.5 px-2 py-3 text-center transition-colors hover:bg-white/[0.04] sm:px-5"
          >
            <span className="truncate text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-400 sm:text-[12px]">
              {s.label}
            </span>
            <span className="flex-shrink-0 text-[14px] font-semibold tabular-nums text-neutral-200 sm:text-[15px]">
              {s.value}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
