import { useCallback, useEffect, useState } from 'react';
import type { Release, ReleaseInput } from './types';
import { supabase } from './supabaseClient';

export function useReleases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    const { data, error: err } = await supabase
      .from('releases')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) {
      setError(err.message || 'Could not load releases. Please try again.');
      setReleases([]);
    } else {
      setReleases((data ?? []) as Release[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createRelease = useCallback(
    async (input: ReleaseInput): Promise<string | null> => {
      const { data, error: err } = await supabase
        .from('releases')
        .insert(input)
        .select()
        .maybeSingle();
      if (err || !data) {
        return err?.message ?? 'Could not create the release.';
      }
      setReleases((prev) => [data as Release, ...prev]);
      return null;
    },
    []
  );

  const updateRelease = useCallback(
    async (id: string, input: ReleaseInput): Promise<string | null> => {
      const { data, error: err } = await supabase
        .from('releases')
        .update(input)
        .eq('id', id)
        .select()
        .maybeSingle();
      if (err || !data) {
        return err?.message ?? 'Could not save the release.';
      }
      setReleases((prev) =>
        prev.map((r) => (r.id === id ? (data as Release) : r))
      );
      return null;
    },
    []
  );

  const deleteRelease = useCallback(async (id: string): Promise<string | null> => {
    const { error: err } = await supabase.from('releases').delete().eq('id', id);
    if (err) {
      return err.message ?? 'Could not delete the release.';
    }
    setReleases((prev) => prev.filter((r) => r.id !== id));
    return null;
  }, []);

  return { releases, loading, error, refresh, createRelease, updateRelease, deleteRelease };
}
