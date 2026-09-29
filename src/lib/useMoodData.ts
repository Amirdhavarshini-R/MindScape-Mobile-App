import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import type { MoodEntry, MoodEntry as _MoodEntry } from './types';

export interface DayMood {
  date: string;
  score: number;
  emoji: string;
}

export function useMoodData(userId: string | undefined) {
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayMood, setTodayMood] = useState<MoodEntry | null>(null);

  const loadEntries = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('mood_entries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(90);
    if (data) {
      setEntries(data as MoodEntry[]);
      const today = new Date().toDateString();
      const todays = (data as MoodEntry[]).find(
        (e) => new Date(e.created_at).toDateString() === today
      );
      setTodayMood(todays ?? null);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  async function addMood(score: number, emotions: string[], note: string) {
    if (!userId) return;
    const { data, error } = await supabase
      .from('mood_entries')
      .insert({ user_id: userId, mood_score: score, emotions, note })
      .select()
      .maybeSingle();
    if (!error && data) {
      setEntries((prev) => [data as MoodEntry, ...prev]);
      setTodayMood(data as MoodEntry);
    }
    return { error: error?.message ?? null };
  }

  async function deleteMood(id: string) {
    const { error } = await supabase.from('mood_entries').delete().eq('id', id);
    if (!error) {
      setEntries((prev) => prev.filter((e) => e.id !== id));
    }
  }

  return { entries, loading, todayMood, addMood, deleteMood, reload: loadEntries };
}
