import type { Release } from './types';

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function daysUntil(iso: string): number {
  const target = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  const now = new Date(`${todayISO()}T00:00:00`);
  return Math.round((target.getTime() - now.getTime()) / 86_400_000);
}

export type ReleaseTiming = {
  label: string;
  tone: 'overdue' | 'soon' | 'normal';
};

export function timingFor(release: Release): ReleaseTiming {
  if (release.status === 'Released') {
    return { label: 'Published', tone: 'normal' };
  }
  const days = daysUntil(release.release_date);
  if (days < 0) {
    return {
      label: `Release date overdue by ${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'}`,
      tone: 'overdue',
    };
  }
  if (days === 0) return { label: 'Releasing today', tone: 'soon' };
  if (days === 1) return { label: 'Releasing tomorrow', tone: 'soon' };
  if (days <= 7) return { label: `Releasing in ${days} days`, tone: 'soon' };
  if (days <= 14) return { label: 'Releasing next week', tone: 'normal' };
  return { label: `Releasing in ${days} days`, tone: 'normal' };
}

export function isUpcoming(release: Release): boolean {
  return release.status !== 'Released';
}

export function isOverdue(release: Release): boolean {
  return release.status !== 'Released' && daysUntil(release.release_date) < 0;
}
