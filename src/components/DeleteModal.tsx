import { AlertTriangle } from 'lucide-react';
import type { Release } from '../lib/types';
import { Modal } from './Modal';

type DeleteModalProps = {
  release: Release;
  onConfirm: () => void;
  onCancel: () => void;
  deleting: boolean;
};

export function DeleteModal({ release, onConfirm, onCancel, deleting }: DeleteModalProps) {
  return (
    <Modal title="Delete Release" onClose={onCancel}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400">
          <AlertTriangle size={18} />
        </span>
        <div>
          <p className="text-[14px] text-zinc-200">
            Delete <span className="font-semibold">{release.title}</span>?
          </p>
          <p className="mt-1 text-[13px] text-zinc-500">
            This will permanently remove the release and cannot be undone.
          </p>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="rounded-lg border border-white/10 px-4 py-2 text-[13px] text-zinc-300 transition-colors hover:bg-white/[0.06]"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={deleting}
          className="rounded-lg bg-red-500 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-red-400 disabled:opacity-50"
        >
          {deleting ? 'Deleting…' : 'Delete release'}
        </button>
      </div>
    </Modal>
  );
}
