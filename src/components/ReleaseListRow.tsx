import { Calendar, ExternalLink, Mic2 } from 'lucide-react';
import type { Release } from '../lib/types';
import { formatDate } from '../lib/dateUtils';
import { CoverImage } from './CoverImage';
import { ReleaseActionsMenu } from './ReleaseActionsMenu';
import { StatusBadge } from './StatusBadge';

type ReleaseListRowProps = {
  release: Release;
  onOpen: (r: Release) => void;
  onEdit: (r: Release) => void;
  onDelete: (r: Release) => void;
  onArchive: (r: Release) => void;
};

export function ReleaseListRow({
  release,
  onOpen,
  onEdit,
  onDelete,
  onArchive,
}: ReleaseListRowProps) {
  return (
    <div
      onClick={() => onOpen(release)}
      className="group flex w-full cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0e0e10] px-3 py-2 transition-colors hover:border-white/[0.18] hover:bg-[#141417] sm:flex-nowrap sm:gap-4"
    >
      {/* 1. Cover first */}
      <CoverImage
        src={release.cover_image}
        alt={release.title}
        className="h-12 w-12 flex-shrink-0 rounded-lg"
      />

      {/* 2. Song name + singer below it */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate text-[14px] font-semibold leading-tight text-zinc-100">
            {release.title}
          </h3>
          <span className="hidden rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400 md:inline-block">
            {release.type}
          </span>
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-zinc-400">
          <Mic2 size={12} className="flex-shrink-0 text-blue-400/90" />
          <span className="truncate">
            {release.singers || 'Artist not set'}
          </span>
        </p>
      </div>

      {/* 3. Status */}
      <div className="flex-shrink-0">
        <StatusBadge status={release.status} />
      </div>

      {/* 4. Tag(s) of where it is getting released */}
      <div className="flex flex-wrap items-center gap-1 sm:max-w-[240px] sm:justify-end">
        {release.platforms.length > 0 ? (
          <>
            {release.platforms.slice(0, 2).map((p) => (
              <span
                key={p}
                className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300"
              >
                {p}
              </span>
            ))}
            {release.platforms.length > 2 && (
              <span className="rounded-md border border-white/[0.06] bg-white/[0.02] px-1.5 py-0.5 text-[11px] text-zinc-500">
                +{release.platforms.length - 2}
              </span>
            )}
          </>
        ) : (
          <span className="rounded-md border border-dashed border-white/[0.08] px-2 py-0.5 text-[11px] text-zinc-600">
            No platform
          </span>
        )}
      </div>

      {/* Release date + quick link + actions */}
      <div className="ml-auto flex flex-shrink-0 items-center gap-2 sm:ml-0">
        <span className="hidden items-center gap-1 text-[11px] text-zinc-500 lg:inline-flex">
          <Calendar size={12} />
          {formatDate(release.release_date)}
        </span>

        {release.links.length > 0 && (
          <a
            href={release.links[0]}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            title="Open link"
            className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] p-1.5 text-neutral-200 transition-colors hover:border-white/30 hover:bg-white hover:text-black"
          >
            <ExternalLink size={13} />
          </a>
        )}

        <ReleaseActionsMenu
          release={release}
          onEdit={onEdit}
          onArchive={onArchive}
          onDelete={onDelete}
          alwaysVisible
          buttonClassName="text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
        />
      </div>
    </div>
  );
}
