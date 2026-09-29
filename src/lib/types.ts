export interface Profile {
  id: string;
  display_name: string;
  avatar_emoji: string;
  onboarding_complete: boolean;
  daily_reminder: boolean;
  reminder_time: string;
  created_at: string;
  updated_at: string;
}

export interface MoodEntry {
  id: string;
  user_id: string;
  mood_score: number;
  emotions: string[];
  note: string;
  created_at: string;
}

export interface DiaryEntry {
  id: string;
  user_id: string;
  title: string;
  content: string;
  mood_tag: string;
  created_at: string;
}

export interface SupportContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  emoji: string;
  is_primary: boolean;
  created_at: string;
}

export interface GameScore {
  id: string;
  user_id: string;
  game_name: string;
  score: number;
  duration_seconds: number;
  post_game_feeling: string | null;
  game_session_id: string | null;
  created_at: string;
}

export interface SupportAlert {
  id: string;
  user_id: string;
  alert_type: string;
  message: string;
  consecutive_count: number;
  created_at: string;
}

export interface SleepLog {
  id: string;
  user_id: string;
  bedtime: string | null;
  wake_time: string | null;
  quality: number;
  notes: string;
  created_at: string;
}

export interface BreathingSession {
  id: string;
  user_id: string;
  technique: string;
  duration_seconds: number;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export type ScreenName =
  | 'dashboard'
  | 'mood'
  | 'breathing'
  | 'calendar'
  | 'chatbot'
  | 'diary'
  | 'games'
  | 'music'
  | 'reports'
  | 'sleep'
  | 'support'
  | 'setup'
  | 'login';

export interface MoodLevel {
  score: number;
  label: string;
  emoji: string;
  color: string;
  bg: string;
}

export const MOOD_LEVELS: MoodLevel[] = [
  { score: 1, label: 'Struggling', emoji: '😔', color: 'text-rose-600', bg: 'bg-rose-100' },
  { score: 2, label: 'Low', emoji: '😕', color: 'text-orange-500', bg: 'bg-orange-100' },
  { score: 3, label: 'Okay', emoji: '😐', color: 'text-amber-500', bg: 'bg-amber-100' },
  { score: 4, label: 'Good', emoji: '🙂', color: 'text-lime-600', bg: 'bg-lime-100' },
  { score: 5, label: 'Great', emoji: '😄', color: 'text-emerald-600', bg: 'bg-emerald-100' },
];

export const EMOTION_TAGS = [
  'anxious', 'calm', 'sad', 'happy', 'angry', 'grateful',
  'tired', 'energetic', 'stressed', 'peaceful', 'lonely', 'hopeful',
  'frustrated', 'content', 'overwhelmed', 'motivated',
];

export const BREATHING_TECHNIQUES = [
  { id: 'box', name: 'Box Breathing', desc: '4-4-4-4 pattern for calm focus', inhale: 4, hold1: 4, exhale: 4, hold2: 4, color: 'from-sky-400 to-blue-500' },
  { id: '478', name: '4-7-8 Relaxation', desc: 'Deep relaxation for sleep', inhale: 4, hold1: 7, exhale: 8, hold2: 0, color: 'from-indigo-400 to-purple-500' },
  { id: 'calm', name: 'Calming Breath', desc: 'Quick stress relief', inhale: 4, hold1: 2, exhale: 6, hold2: 0, color: 'from-teal-400 to-emerald-500' },
];
