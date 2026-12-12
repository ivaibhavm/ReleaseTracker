import { Calendar, ExternalLink, Mic2 } from 'lucide-react';
import type { Release } from '../lib/types';
import { formatDate, timingFor } from '../lib/dateUtils';
import { CoverImage } from './CoverImage';
import { ReleaseActionsMenu } from './ReleaseActionsMenu';
import { StatusBadge } from './StatusBadge';

type ReleaseCardProps = {
  release: Release;
  onOpen: (r: Release) => void;
  onEdit: (r: Release) => void;
  onDelete: (r: Release) => void;
  onArchive: (r: Release) => void;
};

export function ReleaseCard({ release, onOpen, onEdit, onDelete, onArchive }: ReleaseCardProps) {
  const timing = timingFor(release);

  return (
    <div
      onClick={() => onOpen(release)}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e0e10] transition-colors duration-200 hover:border-white/[0.18] hover:bg-[#141417]"
    >
      <div className="relative overflow-hidden">
        <CoverImage
          src={release.cover_image}
          alt={release.title}
          className="aspect-[16/10] w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0e10] via-black/25 to-black/15" />
        <div className="absolute left-3 top-3">
          <StatusBadge status={release.status} />
        </div>
        <div className="absolute bottom-2.5 left-3">
          <span className="inline-flex items-center rounded-md border border-white/10 bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-200 backdrop-blur-md">
            {release.type}
          </span>
        </div>
        <div className="absolute right-3 top-3">
          <ReleaseActionsMenu
            release={release}
            onEdit={onEdit}
            onArchive={onArchive}
            onDelete={onDelete}
            buttonClassName="border border-white/10 bg-black/60 text-zinc-200 backdrop-blur-md hover:bg-black/80 hover:text-white"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold leading-snug tracking-tight text-zinc-100">
            {release.title}
          </h3>
          {release.singers && (
            <p className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-zinc-300">
              <Mic2 size={13} className="flex-shrink-0 text-blue-400" />
              <span className="truncate">{release.singers}</span>
            </p>
          )}
        </div>

        <div className="mb-4 mt-3 flex items-center justify-between gap-2 text-[12px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={13} className="text-zinc-500" />
            <span>{formatDate(release.release_date)}</span>
          </span>
          {release.status !== 'Released' && (
            <span
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                timing.tone === 'overdue'
                  ? 'bg-red-500/15 text-red-400'
                  : timing.tone === 'soon'
                    ? 'bg-blue-500/15 text-blue-300'
                    : 'bg-white/[0.04] text-zinc-400'
              }`}
            >
              {timing.label}
            </span>
          )}
        </div>

        {(release.platforms.length > 0 || release.links.length > 0) && (
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
            <div className="flex min-w-0 flex-wrap gap-1.5">
              {release.platforms.slice(0, 2).map((p) => (
                <span
                  key={p}
                  className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-400"
                >
                  {p}
                </span>
              ))}
              {release.platforms.length > 2 && (
                <span className="rounded-md border border-white/[0.06] bg-white/[0.02] px-1.5 py-0.5 text-[11px] text-zinc-500">
                  +{release.platforms.length - 2}
                </span>
              )}
            </div>

            {release.links.length > 0 && (
              <a
                href={release.links[0]}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex flex-shrink-0 items-center gap-1 rounded-md border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-white transition-colors hover:border-white/30 hover:bg-white hover:text-black"
              >
                <ExternalLink size={11} /> Listen
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
