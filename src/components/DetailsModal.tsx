import { ExternalLink, Mic2 } from 'lucide-react';
import type { Release } from '../lib/types';
import { formatDate, timingFor } from '../lib/dateUtils';
import { CoverImage } from './CoverImage';
import { StatusBadge } from './StatusBadge';
import { Modal } from './Modal';

type DetailsModalProps = {
  release: Release;
  onClose: () => void;
  onEdit: (r: Release) => void;
  onDelete: (r: Release) => void;
};

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) return null;
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <div className="mt-1 text-[13px] leading-relaxed text-zinc-200">
        {value}
      </div>
    </div>
  );
}

export function DetailsModal({ release, onClose, onEdit, onDelete }: DetailsModalProps) {
  const timing = timingFor(release);
  const showOverdue = release.status !== 'Released' && timing.tone === 'overdue';

  return (
    <Modal title="Release Details" onClose={onClose} wide>
      <div className="flex flex-col gap-5 sm:flex-row">
        <CoverImage
          src={release.cover_image}
          alt={release.title}
          className="aspect-square w-full flex-shrink-0 rounded-xl sm:w-44"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {release.type}
          </p>
          <h3 className="mt-1 text-xl font-semibold tracking-tight text-zinc-100">
            {release.title}
          </h3>
          {release.singers && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[14px] font-medium text-zinc-300">
              <Mic2 size={14} className="flex-shrink-0 text-blue-400" />
              <span>{release.singers}</span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={release.status} />
            {showOverdue && (
              <span className="text-[12px] font-medium text-red-400">
                {timing.label}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <DetailRow
              label="Planned release date"
              value={formatDate(release.release_date)}
            />
            <DetailRow
              label="Actual publication"
              value={formatDate(release.published_at)}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <DetailRow label="Description" value={release.description} />

        <DetailRow
          label="Platforms"
          value={
            <div className="flex flex-wrap gap-1.5">
              {release.platforms.map((p) => (
                <span
                  key={p}
                  className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[12px] text-zinc-300"
                >
                  {p}
                </span>
              ))}
            </div>
          }
        />

        <DetailRow
          label="Links"
          value={
            <div className="flex flex-col gap-1.5">
              {release.links.map((l, i) => (
                <a
                  key={`${l}-${i}`}
                  href={l}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex max-w-full items-center gap-1.5 truncate text-blue-300 transition-colors hover:text-blue-200"
                >
                  <ExternalLink size={13} className="flex-shrink-0" />
                  <span className="truncate">{l}</span>
                </a>
              ))}
            </div>
          }
        />

        <DetailRow label="Internal notes" value={release.notes} />

        <p className="border-t border-white/[0.08] pt-4 text-[11px] text-zinc-500">
          Created {formatDate(release.created_at.slice(0, 10))} · Last updated{' '}
          {formatDate(release.updated_at.slice(0, 10))}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onEdit(release)}
            className="rounded-lg bg-neutral-200 px-4 py-2 text-[13px] font-semibold text-neutral-950 transition-colors hover:bg-white"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(release)}
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-[13px] font-medium text-red-400 transition-colors hover:bg-red-500/20"
          >
            Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}
