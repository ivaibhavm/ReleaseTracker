import { Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  searchExternalCatalog,
  type CatalogMatch,
} from '../lib/externalCatalog';
import { RELEASE_STATUSES, RELEASE_TYPES, PLATFORMS, type Release } from '../lib/types';
import { Modal } from './Modal';
import { SlowApiLoader } from './SlowApiLoader';

type ReleaseFormProps = {
  initial?: Release | null;
  onSave: (values: ReleaseFormValues) => Promise<string | null>;
  onClose: () => void;
};

export type ReleaseFormValues = {
  title: string;
  description: string | null;
  type: string;
  cover_image: string | null;
  release_date: string;
  published_at: string | null;
  status: string;
  platforms: string[];
  links: string[];
  singers: string | null;
  notes: string | null;
  archived: boolean;
};

const labelCls =
  'mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500';
const inputCls =
  'w-full rounded-lg border border-neutral-800 bg-neutral-900/80 px-3 py-2 text-[13px] text-neutral-200 placeholder:text-neutral-600 outline-none transition-colors focus:border-neutral-600 [color-scheme:dark]';

export function ReleaseForm({ initial, onSave, onClose }: ReleaseFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [singers, setSingers] = useState(initial?.singers ?? '');
  const [type, setType] = useState(initial?.type ?? 'Single');
  const [releaseDate, setReleaseDate] = useState(
    initial?.release_date ?? ''
  );
  const [status, setStatus] = useState(initial?.status ?? 'Draft');
  const [coverImage, setCoverImage] = useState(initial?.cover_image ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [platforms, setPlatforms] = useState<string[]>(initial?.platforms ?? []);
  const [links, setLinks] = useState<string>(initial?.links.join('\n') ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [publishedAt, setPublishedAt] = useState(initial?.published_at ?? '');

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mbLoading, setMbLoading] = useState(false);
  const [mbError, setMbError] = useState<string | null>(null);
  const [mbMatches, setMbMatches] = useState<CatalogMatch[]>([]);

  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    release_date?: string;
    cover_image?: string;
  }>({});

  const togglePlatform = (p: string) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const handleCatalogLookup = async () => {
    if (!title.trim() && !singers.trim()) {
      setMbError('Enter a release title or singer name first.');
      return;
    }
    setMbLoading(true);
    setMbError(null);
    setMbMatches([]);
    try {
      const results = await searchExternalCatalog(title, singers, 5);
      if (results.length === 0) {
        setMbError('No matching release found from the external API.');
      } else {
        setMbMatches(results);
      }
    } catch (err) {
      setMbError(
        err instanceof Error ? err.message : 'Could not fetch from external API.'
      );
    } finally {
      setMbLoading(false);
    }
  };

  const applyCatalogMatch = (m: CatalogMatch) => {
    if (m.title) setTitle(m.title);
    if (m.singers) setSingers(m.singers);
    if (RELEASE_TYPES.includes(m.type as (typeof RELEASE_TYPES)[number])) {
      setType(m.type);
    }
    if (m.release_date && !releaseDate) setReleaseDate(m.release_date);
    if (m.cover_image) setCoverImage(m.cover_image);
    if (m.description && !description.trim()) setDescription(m.description);
    setLinks((prev) => {
      const existing = prev
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (existing.includes(m.sourceUrl)) return prev;
      return [...existing, m.sourceUrl].join('\n');
    });
    setMbMatches([]);
  };

  const validate = (): boolean => {
    const errors: typeof fieldErrors = {};
    if (!title.trim()) errors.title = 'Release title is required.';
    if (!releaseDate) errors.release_date = 'Release date is required.';
    if (coverImage.trim() && !/^https?:\/\/.+/i.test(coverImage.trim())) {
      errors.cover_image = 'Cover image must be a valid URL starting with http(s)://';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSaving(true);
    const err = await onSave({
      title: title.trim(),
      description: description.trim() || null,
      type,
      cover_image: coverImage.trim() || null,
      release_date: releaseDate,
      published_at: publishedAt || null,
      status,
      platforms,
      links: links
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^https?:\/\/.+/i.test(l)),
      singers: singers.trim() || null,
      notes: notes.trim() || null,
      archived: initial?.archived ?? false,
    });
    setSaving(false);
    if (err) setFormError(err);
    else onClose();
  };

  return (
    <Modal
      title={initial ? 'Edit Release' : 'Add Release'}
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelCls}>Release title *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Midnight Frequencies"
              className={inputCls}
            />
            {fieldErrors.title && (
              <p className="mt-1 text-[12px] text-red-400">{fieldErrors.title}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <label className={labelCls}>Singer name(s)</label>
                <input
                  value={singers}
                  onChange={(e) => setSingers(e.target.value)}
                  placeholder="e.g. Aria Vance, Leo K."
                  className={inputCls}
                />
              </div>
              <button
                type="button"
                onClick={() => void handleCatalogLookup()}
                disabled={mbLoading}
                className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-[12px] font-medium text-neutral-200 transition-colors hover:border-neutral-600 hover:bg-neutral-800 disabled:opacity-50"
              >
                {mbLoading ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Sparkles size={13} />
                )}
                Fetch from API
              </button>
            </div>
            {mbLoading && (
              <SlowApiLoader
                compact
                initialMessage="Looking up release metadata from external API…"
              />
            )}
            {mbError && (
              <p className="mt-1.5 text-[12px] text-amber-300">{mbError}</p>
            )}
            {mbMatches.length > 0 && (
              <div className="mt-2 space-y-1.5 rounded-lg border border-white/10 bg-black/30 p-2">
                <p className="px-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  Select a matching release to auto-fill
                </p>
                {mbMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => applyCatalogMatch(m)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition-colors hover:bg-white/10"
                  >
                    <span className="truncate font-medium text-zinc-200">
                      {m.title}{' '}
                      <span className="font-normal text-zinc-400">
                        — {m.singers || 'Unknown'} ({m.release_date})
                      </span>
                    </span>
                    <span className="flex-shrink-0 text-[11px] text-blue-300">
                      {m.cover_image ? 'With cover' : 'Use'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className={labelCls}>Release type *</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={inputCls}
            >
              {RELEASE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputCls}
            >
              {RELEASE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Release date *</label>
            <input
              type="date"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className={inputCls}
            />
            {fieldErrors.release_date && (
              <p className="mt-1 text-[12px] text-red-400">
                {fieldErrors.release_date}
              </p>
            )}
          </div>

          <div>
            <label className={labelCls}>Actual publication date</label>
            <input
              type="date"
              value={publishedAt}
              onChange={(e) => setPublishedAt(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>Cover image / poster URL</label>
            <input
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://…"
              className={inputCls}
            />
            {fieldErrors.cover_image && (
              <p className="mt-1 text-[12px] text-red-400">
                {fieldErrors.cover_image}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Short project description"
              className={`${inputCls} resize-none`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>Release platforms</label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => {
                const active = platforms.includes(p);
                return (
                  <button
                    type="button"
                    key={p}
                    onClick={() => togglePlatform(p)}
                    className={`rounded-lg border px-2.5 py-1 text-[12px] transition-colors ${
                      active
                        ? 'border-blue-500/50 bg-blue-500/15 text-blue-300'
                        : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08]'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>Links (one per line)</label>
            <textarea
              value={links}
              onChange={(e) => setLinks(e.target.value)}
              rows={2}
              placeholder={'https://youtube.com/…\nhttps://open.spotify.com/…'}
              className={`${inputCls} resize-none`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>Internal notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Visible to the studio only"
              className={inputCls}
            />
          </div>
        </div>

        {formError && (
          <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[13px] text-red-400">
            {formError}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-4 py-2 text-[13px] text-zinc-300 transition-colors hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-neutral-200 px-4 py-2 text-[13px] font-semibold text-neutral-950 transition-colors hover:bg-white disabled:opacity-50"
          >
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Add release'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
