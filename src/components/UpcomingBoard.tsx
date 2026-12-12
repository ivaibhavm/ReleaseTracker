import { useMemo, useState } from 'react';
import {
  STATUS_DESCRIPTIONS,
  type LayoutMode,
  type Release,
} from '../lib/types';
import { ReleaseCard } from './ReleaseCard';
import { ReleaseListRow } from './ReleaseListRow';

const STAGES = ['Draft', 'In Production', 'In Review', 'Scheduled', 'On Hold'];

type UpcomingBoardProps = {
  releases: Release[];
  layout: LayoutMode;
  onOpen: (r: Release) => void;
  onEdit: (r: Release) => void;
  onDelete: (r: Release) => void;
  onArchive: (r: Release) => void;
};

export function UpcomingBoard({
  releases,
  layout,
  onOpen,
  onEdit,
  onDelete,
  onArchive,
}: UpcomingBoardProps) {
  const [activeStage, setActiveStage] = useState<string | null>(null);

  const byStage = useMemo(() => {
    const map: Record<string, Release[]> = {};
    for (const stage of STAGES) map[stage] = [];
    for (const r of releases) {
      if (STAGES.includes(r.status)) map[r.status].push(r);
    }
    for (const stage of STAGES) {
      map[stage].sort((a, b) => a.release_date.localeCompare(b.release_date));
    }
    return map;
  }, [releases]);

  const visibleStages = activeStage ? [activeStage] : STAGES;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setActiveStage(null)}
          className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
            activeStage === null
              ? 'border-white bg-white font-medium text-black'
              : 'border-neutral-800 bg-neutral-900/70 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
          }`}
        >
          All stages
        </button>
        {STAGES.map((stage) => {
          const count = byStage[stage].length;
          if (count === 0) return null;
          return (
            <button
              key={stage}
              onClick={() => setActiveStage(stage)}
              title={STATUS_DESCRIPTIONS[stage]}
              className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                activeStage === stage
                  ? 'border-white bg-white font-medium text-black'
                  : 'border-neutral-800 bg-neutral-900/70 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
              }`}
            >
              {stage}
              <span className="ml-1.5 text-zinc-500">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-8">
        {visibleStages.map((stage) => {
          const items = byStage[stage];
          if (items.length === 0) return null;
          return (
            <div key={stage}>
              <div className="mb-3 flex items-baseline gap-2">
                <h3 className="text-[13px] font-semibold tracking-tight text-zinc-200">
                  {stage}
                </h3>
                <span className="text-[12px] text-zinc-500">
                  {items.length} {items.length === 1 ? 'release' : 'releases'}
                </span>
                <span className="ml-1 hidden text-[12px] text-zinc-600 sm:inline">
                  {STATUS_DESCRIPTIONS[stage]}
                </span>
              </div>
              {layout === 'list' ? (
                <div className="space-y-2">
                  {items.map((r) => (
                    <ReleaseListRow
                      key={r.id}
                      release={r}
                      onOpen={onOpen}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onArchive={onArchive}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {items.map((r) => (
                    <ReleaseCard
                      key={r.id}
                      release={r}
                      onOpen={onOpen}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onArchive={onArchive}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
