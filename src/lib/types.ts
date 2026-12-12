export const RELEASE_STATUSES = [
  'Draft',
  'In Production',
  'In Review',
  'Scheduled',
  'Released',
  'On Hold',
] as const;

export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

export const RELEASE_TYPES = [
  'Single',
  'Album',
  'EP',
  'Music Video',
  'Visualizer',
  'Short Film',
  'Feature Film',
  'Documentary',
] as const;

export type ReleaseType = (typeof RELEASE_TYPES)[number];

export const PLATFORMS = [
  'YouTube',
  'Spotify',
  'Apple Music',
  'SoundCloud',
  'Bandcamp',
  'Vimeo',
  'Netflix',
  'Film Festival',
] as const;

export type Platform = (typeof PLATFORMS)[number];

export type Release = {
  id: string;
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
  created_at: string;
  updated_at: string;
};

export type ReleaseInput = {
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

export type ViewFilter = 'all' | 'upcoming' | 'released';

export type LayoutMode = 'list' | 'grid';

export type SortOption = 'date-asc' | 'date-desc' | 'title-asc';

export const STATUS_DESCRIPTIONS: Record<string, string> = {
  Draft: 'Idea or planned project — production has not started',
  'In Production': 'Currently being created or prepared',
  'In Review': 'Awaiting approval, feedback, or final checks',
  Scheduled: 'Ready and locked in for its release date',
  Released: 'Officially published',
  'On Hold': 'Temporarily paused',
};

export const STATUS_STYLES: Record<string, string> = {
  Draft: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  'In Production': 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  'In Review': 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Scheduled: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Released: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'On Hold': 'bg-red-500/15 text-red-300 border-red-500/30',
};

export const STATUS_DOTS: Record<string, string> = {
  Draft: 'bg-zinc-400',
  'In Production': 'bg-blue-400',
  'In Review': 'bg-violet-400',
  Scheduled: 'bg-amber-400',
  Released: 'bg-emerald-400',
  'On Hold': 'bg-red-400',
};
