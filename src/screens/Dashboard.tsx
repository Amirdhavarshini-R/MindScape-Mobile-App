import { useAuth } from '@/lib/auth';
import { useMoodData } from '@/lib/useMoodData';
import type { ScreenName } from '@/lib/types';
import { MOOD_LEVELS } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { LogOut, Calendar as CalIcon, Wind, BookOpen, Gamepad2, Music, BarChart3, Moon, Heart, MessageCircle, Smile, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';

interface Props {
  onNavigate: (screen: ScreenName) => void;
}

export default function Dashboard({ onNavigate }: Props) {
  const { profile, user, signOut } = useAuth();
  const { todayMood, entries } = useMoodData(user?.id);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (entries.length === 0) return;
    let s = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const has = entries.some((e) => new Date(e.created_at).toDateString() === d.toDateString());
      if (has) s++;
      else if (i > 0) break;
    }
    setStreak(s);
  }, [entries]);

  const todayLevel = todayMood ? MOOD_LEVELS[todayMood.mood_score - 1] : null;

  const dashboardInsight = useMemo(() => {
    if (!todayMood || entries.length < 2) return null;
    const prior = entries.filter(
      (e) => e.id !== todayMood.id && new Date(e.created_at).toDateString() !== new Date().toDateString()
    );
    const last7 = prior.slice(0, 7);
    if (last7.length === 0) return null;
    const avg7 = last7.reduce((s, e) => s + e.mood_score, 0) / last7.length;
    const diff = todayMood.mood_score - avg7;
    const trend: 'up' | 'down' | 'same' = diff > 0.5 ? 'up' : diff < -0.5 ? 'down' : 'same';

    let tip = '';
    if (todayMood.mood_score <= 2) {
      tip = 'You\'re having a tough day. A breathing exercise or reaching out to someone might help.';
    } else if (todayMood.mood_score === 3) {
      tip = 'Feeling okay. A short game or journal entry could give you a gentle lift.';
    } else {
      tip = 'You\'re doing great today! Consider journaling what\'s going well to remember later.';
    }

    return { avg7, trend, diff, tip };
  }, [todayMood, entries]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  const menuItems: { screen: ScreenName; label: string; desc: string; icon: React.ReactNode; color: string }[] = [
    { screen: 'mood', label: 'Mood Check-In', desc: 'How are you feeling?', icon: <Smile className="w-6 h-6" />, color: 'from-amber-400 to-orange-500' },
    { screen: 'breathing', label: 'Breathing', desc: 'Calm your mind', icon: <Wind className="w-6 h-6" />, color: 'from-sky-400 to-blue-500' },
    { screen: 'diary', label: 'Journal', desc: 'Write your thoughts', icon: <BookOpen className="w-6 h-6" />, color: 'from-teal-400 to-emerald-500' },
    { screen: 'games', label: 'Mini Games', desc: 'Relax & play', icon: <Gamepad2 className="w-6 h-6" />, color: 'from-pink-400 to-rose-500' },
    { screen: 'music', label: 'Music', desc: 'Soothing sounds', icon: <Music className="w-6 h-6" />, color: 'from-violet-400 to-indigo-500' },
    { screen: 'calendar', label: 'Calendar', desc: 'Mood history', icon: <CalIcon className="w-6 h-6" />, color: 'from-cyan-400 to-teal-500' },
    { screen: 'chatbot', label: 'Companion', desc: 'Chat with AI', icon: <MessageCircle className="w-6 h-6" />, color: 'from-emerald-400 to-green-500' },
    { screen: 'sleep', label: 'Sleep', desc: 'Track your rest', icon: <Moon className="w-6 h-6" />, color: 'from-indigo-400 to-blue-600' },
    { screen: 'support', label: 'Support Circle', desc: 'Your trusted people', icon: <Heart className="w-6 h-6" />, color: 'from-rose-400 to-pink-500' },
    { screen: 'reports', label: 'Reports', desc: 'Your insights', icon: <BarChart3 className="w-6 h-6" />, color: 'from-slate-500 to-slate-700' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/30 pb-8">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-xl shadow-sm">
              {profile?.avatar_emoji ?? '🌿'}
            </div>
            <div>
              <p className="text-xs text-slate-400">{greeting},</p>
              <p className="font-bold text-slate-800 text-sm">{profile?.display_name || 'Friend'}</p>
            </div>
          </div>
          <button onClick={signOut} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-5 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Today's Mood</p>
            {todayLevel ? (
              <div className="flex items-center gap-3 mt-2">
                <span className="text-3xl">{todayLevel.emoji}</span>
                <div>
                  <p className={`font-bold ${todayLevel.color}`}>{todayLevel.label}</p>
                  <p className="text-xs text-slate-400">Checked in</p>
                </div>
              </div>
            ) : (
              <button onClick={() => onNavigate('mood')} className="mt-2 text-sm font-semibold text-teal-600 hover:text-teal-700">
                Check in now →
              </button>
            )}
          </div>

          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Streak</p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold text-slate-800">{streak}</span>
              <span className="text-sm text-slate-400">days</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Keep it going!</p>
          </div>

          <div className="bg-gradient-to-br from-teal-500 to-emerald-500 rounded-3xl p-5 shadow-lg shadow-teal-200/50 text-white">
            <p className="text-xs font-semibold text-white/70 uppercase tracking-wide">Total Check-ins</p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold">{entries.length}</span>
            </div>
            <p className="text-xs text-white/70 mt-1">Keep tracking</p>
          </div>
        </div>

        {dashboardInsight && todayLevel && (
          <div className={`rounded-3xl p-5 shadow-sm border mb-6 animate-fadeIn ${
            dashboardInsight.trend === 'up' ? 'bg-emerald-50 border-emerald-100' :
            dashboardInsight.trend === 'down' ? 'bg-rose-50 border-rose-100' :
            'bg-amber-50 border-amber-100'
          }`}>
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                dashboardInsight.trend === 'up' ? 'bg-emerald-100' :
                dashboardInsight.trend === 'down' ? 'bg-rose-100' : 'bg-amber-100'
              }`}>
                {dashboardInsight.trend === 'up' && <TrendingUp className="w-6 h-6 text-emerald-600" />}
                {dashboardInsight.trend === 'down' && <TrendingDown className="w-6 h-6 text-rose-600" />}
                {dashboardInsight.trend === 'same' && <Minus className="w-6 h-6 text-amber-600" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-slate-800 text-sm">Today's Insight</h3>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    dashboardInsight.trend === 'up' ? 'bg-emerald-100 text-emerald-600' :
                    dashboardInsight.trend === 'down' ? 'bg-rose-100 text-rose-600' :
                    'bg-amber-100 text-amber-600'
                  }`}>
                    {dashboardInsight.trend === 'up' ? 'Above average' : dashboardInsight.trend === 'down' ? 'Below average' : 'On track'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-2">
                  Your mood today ({todayLevel.label}) is{' '}
                  {dashboardInsight.trend === 'up' ? 'higher than' : dashboardInsight.trend === 'down' ? 'lower than' : 'about the same as'}
                  {' '}your 7-day average of {dashboardInsight.avg7.toFixed(1)}.
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">{dashboardInsight.tip}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {menuItems.map((item) => (
            <button
              key={item.screen}
              onClick={() => onNavigate(item.screen)}
              className="group bg-white rounded-3xl p-4 shadow-sm border border-slate-100 hover:shadow-md hover:border-slate-200 transition-all text-left"
            >
              <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform`}>
                {item.icon}
              </div>
              <p className="font-bold text-slate-800 text-sm mt-3">{item.label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
            </button>
          ))}
        </div>

        {entries.length > 0 && (
          <div className="mt-6 bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm mb-3">Recent Check-ins</h3>
            <div className="space-y-2">
              {entries.slice(0, 5).map((e) => {
                const level = MOOD_LEVELS[e.mood_score - 1];
                return (
                  <div key={e.id} className="flex items-center gap-3 py-2">
                    <span className="text-2xl">{level.emoji}</span>
                    <div className="flex-1">
                      <p className={`text-sm font-semibold ${level.color}`}>{level.label}</p>
                      {e.note && <p className="text-xs text-slate-400 truncate">{e.note}</p>}
                    </div>
                    <span className="text-xs text-slate-300">
                      {new Date(e.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
