import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Release } from '../lib/types';

type ReleaseActionsMenuProps = {
  release: Release;
  onEdit: (r: Release) => void;
  onArchive: (r: Release) => void;
  onDelete: (r: Release) => void;
  buttonClassName?: string;
  alwaysVisible?: boolean;
};

export function ReleaseActionsMenu({
  release,
  onEdit,
  onArchive,
  onDelete,
  buttonClassName = '',
  alwaysVisible = false,
}: ReleaseActionsMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  return (
    <div className="relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setMenuOpen((s) => !s)}
        className={`rounded-lg p-1.5 transition-all ${
          alwaysVisible || menuOpen
            ? 'opacity-100'
            : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100'
        } ${buttonClassName}`}
        aria-label="Release actions"
      >
        <MoreHorizontal size={16} />
      </button>

      {menuOpen && (
        <div className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-lg border border-white/10 bg-[#1a1a1c] py-1 shadow-xl">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onEdit(release);
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-zinc-300 hover:bg-white/10"
          >
            <Pencil size={14} /> Edit release
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onArchive(release);
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-zinc-300 hover:bg-white/10"
          >
            {release.archived ? (
              <>
                <ArchiveRestore size={14} /> Restore
              </>
            ) : (
              <>
                <Archive size={14} /> Archive
              </>
            )}
          </button>
          <div className="my-1 border-t border-white/10" />
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDelete(release);
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-red-400 hover:bg-red-500/10"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}
