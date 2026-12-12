import { todayISO } from './dateUtils';
import type { Release, ReleaseInput } from './types';

export type CatalogMatch = {
  id: string;
  title: string;
  singers: string;
  type: string;
  release_date: string;
  cover_image: string | null;
  sourceUrl: string;
  description: string | null;
  isUpcoming: boolean;
  listenCount?: number;
};

type FreshReleaseItem = {
  artist_credit_name?: string;
  caa_id?: number | null;
  caa_release_mbid?: string | null;
  listen_count?: number;
  release_date?: string;
  release_group_mbid?: string;
  release_group_primary_type?: string;
  release_mbid?: string;
  release_name?: string;
  release_tags?: string[];
};

type MbArtistCredit = {
  name?: string;
  joinphrase?: string;
  artist?: { id?: string; name?: string };
};

type MbRelease = {
  id: string;
  title?: string;
  date?: string;
  country?: string;
  'artist-credit'?: MbArtistCredit[];
  'release-group'?: {
    id?: string;
    'primary-type'?: string;
    'secondary-types'?: string[];
  };
  'cover-art-archive'?: {
    front?: boolean;
  };
  'label-info'?: Array<{
    label?: { name?: string };
  }>;
};

const FRESH_RELEASES_URL =
  'https://api.listenbrainz.org/1/explore/fresh-releases/?days=30&past=true&future=true';
const FRESH_CACHE_TTL_MS = 5 * 60 * 1000;

let freshCache: { fetchedAt: number; items: CatalogMatch[] } | null = null;

const MIN_INTERVAL_MS = 1150;
let lastRequestAt = 0;
let requestQueue: Promise<unknown> = Promise.resolve();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function enqueueCatalog<T>(fn: () => Promise<T>): Promise<T> {
  const next = requestQueue.then(async () => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    return fn();
  });
  requestQueue = next.catch(() => undefined);
  return next;
}

export function normalizeReleaseDate(raw?: string | null): string {
  const value = (raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d{4}-\d{2}$/.test(value)) return `${value}-01`;
  if (/^\d{4}$/.test(value)) return `${value}-01-01`;
  return todayISO();
}

function mapReleaseType(primary?: string | null, secondary?: string[]): string {
  const sec = (secondary ?? []).map((s) => s.toLowerCase());
  if (sec.includes('soundtrack')) return 'Album';
  switch ((primary ?? '').toLowerCase()) {
    case 'single':
      return 'Single';
    case 'ep':
      return 'EP';
    case 'album':
      return 'Album';
    default:
      return 'Single';
  }
}

function formatArtistCredits(credits?: MbArtistCredit[]): string {
  if (!credits || credits.length === 0) return '';
  return credits
    .map((c) => `${c.name ?? c.artist?.name ?? ''}${c.joinphrase ?? ''}`)
    .join('')
    .trim();
}

function buildLuceneEscape(term: string): string {
  return term.replace(/([+\-&|!(){}[\]^"~*?:\\/])/g, '\\$1');
}

function caaThumbnailUrl(
  caaReleaseMbid?: string | null,
  caaId?: number | null
): string | null {
  if (!caaReleaseMbid || !caaId) return null;
  return `https://coverartarchive.org/release/${caaReleaseMbid}/${caaId}-500.jpg`;
}

export async function fetchFreshReleases(forceRefresh = false): Promise<CatalogMatch[]> {
  if (
    !forceRefresh &&
    freshCache &&
    Date.now() - freshCache.fetchedAt < FRESH_CACHE_TTL_MS
  ) {
    return freshCache.items;
  }

  const res = await fetch(FRESH_RELEASES_URL, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`External release feed failed (${res.status}).`);
  }

  const json = (await res.json()) as {
    payload?: { releases?: FreshReleaseItem[] };
  };

  const today = todayISO();
  const raw = json.payload?.releases ?? [];
  const mapped: CatalogMatch[] = [];

  for (const item of raw) {
    const id = item.release_mbid || item.release_group_mbid;
    const title = item.release_name?.trim();
    if (!id || !title) continue;

    const releaseDate = normalizeReleaseDate(item.release_date);
    const tags = (item.release_tags ?? []).slice(0, 3);

    mapped.push({
      id,
      title,
      singers: item.artist_credit_name?.trim() || 'Unknown artist',
      type: mapReleaseType(item.release_group_primary_type),
      release_date: releaseDate,
      cover_image: caaThumbnailUrl(item.caa_release_mbid, item.caa_id),
      sourceUrl: item.release_mbid
        ? `https://musicbrainz.org/release/${item.release_mbid}`
        : `https://musicbrainz.org/release-group/${item.release_group_mbid}`,
      description: tags.length > 0 ? `Tags: ${tags.join(', ')}` : null,
      isUpcoming: releaseDate > today,
      listenCount: item.listen_count ?? 0,
    });
  }

  // Sort upcoming first by nearest date, then recent by newest date & listen count
  mapped.sort((a, b) => {
    if (a.isUpcoming !== b.isUpcoming) return a.isUpcoming ? -1 : 1;
    if (a.isUpcoming) {
      const dateCmp = a.release_date.localeCompare(b.release_date);
      if (dateCmp !== 0) return dateCmp;
    } else {
      const dateCmp = b.release_date.localeCompare(a.release_date);
      if (dateCmp !== 0) return dateCmp;
    }
    return (b.listenCount ?? 0) - (a.listenCount ?? 0);
  });

  freshCache = { fetchedAt: Date.now(), items: mapped };
  return mapped;
}

async function fetchCatalogJson<T>(pathAndQuery: string): Promise<T> {
  return enqueueCatalog(async () => {
    const endpoints = [
      `/api/catalog${pathAndQuery}`,
      `https://musicbrainz.org/ws/2${pathAndQuery}`,
    ];

    let lastError = 'Could not reach the external catalog API.';

    for (const url of endpoints) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const isProxy = url.startsWith('/api/');
          const res = await fetch(url, {
            headers: isProxy
              ? { Accept: 'application/json' }
              : {
                  Accept: 'application/json',
                  'Api-User-Agent': 'ReleaseDesk/1.0 (https://musicbrainz.org)',
                },
          });

          const contentType = res.headers.get('content-type') ?? '';
          if (isProxy && (res.status === 404 || !contentType.includes('application/json'))) {
            break;
          }

          if (res.status === 503 || res.status === 429) {
            lastError =
              'External catalog API is busy right now. Try searching the Fresh & Upcoming feed or retry shortly.';
            await sleep(1400 * Math.pow(2, attempt));
            continue;
          }

          if (!res.ok) {
            lastError = `External API request failed (${res.status}).`;
            break;
          }

          return (await res.json()) as T;
        } catch (err) {
          lastError =
            err instanceof Error ? err.message : 'Network error reaching external API.';
          break;
        }
      }
    }

    throw new Error(lastError);
  });
}

async function resolveCoverArtUrl(
  kind: 'release' | 'release-group',
  mbid: string,
  knownFront?: boolean
): Promise<string | null> {
  if (knownFront === false) return null;
  try {
    const res = await fetch(`https://coverartarchive.org/${kind}/${mbid}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      images?: Array<{
        front?: boolean;
        image?: string;
        thumbnails?: { '500'?: string; large?: string };
      }>;
    };
    const front = data.images?.find((img) => img.front) ?? data.images?.[0];
    return front?.thumbnails?.['500'] ?? front?.thumbnails?.large ?? front?.image ?? null;
  } catch {
    return null;
  }
}

export async function searchExternalCatalog(
  titleQuery: string,
  singerQuery?: string,
  limit = 6
): Promise<CatalogMatch[]> {
  const cleanTitle = titleQuery.trim().toLowerCase();
  const cleanSinger = (singerQuery ?? '').trim().toLowerCase();
  if (!cleanTitle && !cleanSinger) return [];

  // Check the fast Fresh Releases feed first (covers past 30d + upcoming 30d)
  let freshMatches: CatalogMatch[] = [];
  try {
    const fresh = await fetchFreshReleases();
    freshMatches = fresh
      .filter((item) => {
        const titleOk = !cleanTitle || item.title.toLowerCase().includes(cleanTitle);
        const singerOk =
          !cleanSinger || item.singers.toLowerCase().includes(cleanSinger);
        return titleOk && singerOk;
      })
      .slice(0, limit);
  } catch {
    // Fallback to catalog search below
  }

  if (freshMatches.length >= limit) {
    return freshMatches;
  }

  const clauses: string[] = [];
  if (titleQuery.trim()) clauses.push(`release:"${buildLuceneEscape(titleQuery.trim())}"`);
  if (singerQuery?.trim()) {
    const firstArtist = singerQuery.trim().split(',')[0].trim();
    if (firstArtist) clauses.push(`artist:"${buildLuceneEscape(firstArtist)}"`);
  }

  try {
    const lucene = encodeURIComponent(clauses.join(' AND '));
    const data = await fetchCatalogJson<{ releases?: MbRelease[] }>(
      `/release?query=${lucene}&fmt=json&limit=${limit}`
    );

    const today = todayISO();
    const seen = new Set(freshMatches.map((m) => m.id));
    const results = [...freshMatches];

    for (const rel of data.releases ?? []) {
      if (!rel.id || !rel.title || seen.has(rel.id)) continue;
      seen.add(rel.id);

      const rgId = rel['release-group']?.id;
      let cover = await resolveCoverArtUrl(
        'release',
        rel.id,
        rel['cover-art-archive']?.front
      );
      if (!cover && rgId) {
        cover = await resolveCoverArtUrl('release-group', rgId);
      }

      const label = rel['label-info']?.[0]?.label?.name;
      const parts = [
        label ? `Label: ${label}` : null,
        rel.country ? `Region: ${rel.country}` : null,
      ].filter(Boolean);

      const releaseDate = normalizeReleaseDate(rel.date);
      results.push({
        id: rel.id,
        title: rel.title,
        singers: formatArtistCredits(rel['artist-credit']) || singerQuery?.trim() || '',
        type: mapReleaseType(
          rel['release-group']?.['primary-type'],
          rel['release-group']?.['secondary-types']
        ),
        release_date: releaseDate,
        cover_image: cover,
        sourceUrl: `https://musicbrainz.org/release/${rel.id}`,
        description: parts.length > 0 ? parts.join(' · ') : null,
        isUpcoming: releaseDate > today,
      });

      if (results.length >= limit) break;
    }

    return results;
  } catch (err) {
    if (freshMatches.length > 0) return freshMatches;
    throw err;
  }
}

export function matchToReleaseInput(match: CatalogMatch): ReleaseInput {
  const today = todayISO();
  const isReleased = match.release_date <= today;

  return {
    title: match.title,
    singers: match.singers || null,
    description: match.description,
    type: match.type,
    cover_image: match.cover_image,
    release_date: match.release_date,
    published_at: isReleased ? match.release_date : null,
    status: isReleased ? 'Released' : 'Scheduled',
    platforms: [],
    links: [match.sourceUrl],
    notes: 'Imported from external API',
    archived: false,
  };
}

export function buildEnrichPatch(
  release: Release,
  match: CatalogMatch
): Partial<ReleaseInput> | null {
  const patch: Partial<ReleaseInput> = {};
  if (!release.cover_image && match.cover_image) {
    patch.cover_image = match.cover_image;
  }
  if (!release.description && match.description) {
    patch.description = match.description;
  }
  if (!release.singers && match.singers) {
    patch.singers = match.singers;
  }
  if (!release.links.includes(match.sourceUrl)) {
    patch.links = [...release.links, match.sourceUrl];
  }
  return Object.keys(patch).length > 0 ? patch : null;
}
