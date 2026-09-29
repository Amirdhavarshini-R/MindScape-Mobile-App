import { supabase } from './supabase';
import type { MoodEntry, DiaryEntry, SupportContact } from './types';

const SAD_THRESHOLD = 2;

export function countConsecutiveSad(entries: MoodEntry[]): number {
  const sorted = [...entries].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  let count = 0;
  for (const e of sorted) {
    if (e.mood_score <= SAD_THRESHOLD) count++;
    else break;
  }
  return count;
}

export async function checkSadStreakActions(userId: string, entries: MoodEntry[]): Promise<void> {
  const sadStreak = countConsecutiveSad(entries);
  if (sadStreak < 3) return;

  // Feature: 3 consecutive sad check-ins → show happy journal entries
  // (handled in the UI via the returned data; here we just prefetch)
  if (sadStreak >= 3) {
    const { data: happyEntries } = await supabase
      .from('diary_entries')
      .select('*')
      .eq('user_id', userId)
      .ilike('mood_tag', '%happy%')
      .order('created_at', { ascending: false })
      .limit(3);
    if (happyEntries && happyEntries.length > 0) {
      // Store in sessionStorage for the UI to pick up
      sessionStorage.setItem('happyJournalEntries', JSON.stringify(happyEntries));
    }
  }

  // Feature: 5+ consecutive sad check-ins → notify support circle
  if (sadStreak >= 5) {
    // Check if we already sent an alert for this streak length
    const { data: existing } = await supabase
      .from('support_alerts')
      .select('id')
      .eq('user_id', userId)
      .eq('alert_type', 'sad_streak_5')
      .order('created_at', { ascending: false })
      .limit(1);

    // Only send if no alert in the last 24 hours
    if (existing && existing.length > 0) {
      const lastAlertTime = new Date((existing[0] as any).created_at).getTime();
      if (Date.now() - lastAlertTime < 24 * 60 * 60 * 1000) return;
    }

    const { data: contacts } = await supabase
      .from('support_contacts')
      .select('*')
      .eq('user_id', userId)
      .order('is_primary', { ascending: false })
      .limit(5);

    if (contacts && contacts.length > 0) {
      const alertMessage = `Hi, this is an automated check-in from Mindscape. Your loved one has been feeling low for ${sadStreak} consecutive check-ins. A kind word or message from you could really help right now.`;

      // Log the alert
      await supabase.from('support_alerts').insert({
        user_id: userId,
        alert_type: 'sad_streak_5',
        message: alertMessage,
        consecutive_count: sadStreak,
      });

      // Open SMS/email to primary contact if phone is available
      const primary = (contacts as SupportContact[]).find((c) => c.is_primary) || (contacts as SupportContact[])[0];
      if (primary?.phone) {
        const smsBody = encodeURIComponent(alertMessage);
        window.open(`sms:${primary.phone}?body=${smsBody}`, '_blank');
      } else if (primary?.email) {
        const subject = encodeURIComponent('Thinking of you');
        const body = encodeURIComponent(alertMessage);
        window.open(`mailto:${primary.email}?subject=${subject}&body=${body}`, '_blank');
      }

      sessionStorage.setItem('supportAlertSent', 'true');
    }
  }
}

export function getHappyJournalEntries(): DiaryEntry[] | null {
  const raw = sessionStorage.getItem('happyJournalEntries');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as DiaryEntry[];
  } catch {
    return null;
  }
}

export function consumeSupportAlert(): boolean {
  const sent = sessionStorage.getItem('supportAlertSent') === 'true';
  if (sent) sessionStorage.removeItem('supportAlertSent');
  return sent;
}
