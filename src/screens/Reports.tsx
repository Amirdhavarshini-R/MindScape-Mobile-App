import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { MOOD_LEVELS, type MoodEntry, type SleepLog, type BreathingSession, type GameScore } from '@/lib/types';
import { ArrowLeft, TrendingUp, Calendar, Moon, Smile, BarChart3, Wind, Gamepad2 } from 'lucide-react';

interface Props {
  onBack: () => void;
}

type Period = 'weekly' | 'monthly' | 'yearly';

export default function Reports({ onBack }: Props) {
  const { user } = useAuth();
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [breathingSessions, setBreathingSessions] = useState<BreathingSession[]>([]);
  const [gameScores, setGameScores] = useState<GameScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('weekly');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('mood_entries').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(400),
      supabase.from('sleep_logs').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(400),
      supabase.from('breathing_sessions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(400),
      supabase.from('game_scores').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(400),
    ]).then(([moodRes, sleepRes, breathRes, gameRes]) => {
      if (moodRes.data) setMoodEntries(moodRes.data as MoodEntry[]);
      if (sleepRes.data) setSleepLogs(sleepRes.data as SleepLog[]);
      if (breathRes.data) setBreathingSessions(breathRes.data as BreathingSession[]);
      if (gameRes.data) setGameScores(gameRes.data as GameScore[]);
      setLoading(false);
    });
  }, [user]);

  const periodDays: Record<Period, number> = { weekly: 7, monthly: 30, yearly: 365 };
  const periodMs = periodDays[period] * 86400000;

  const periodMoods = useMemo(() =>
    moodEntries.filter((e) => new Date(e.created_at) > new Date(Date.now() - periodMs)),
    [moodEntries, periodMs]
  );

  const periodSleep = useMemo(() =>
    sleepLogs.filter((e) => new Date(e.created_at) > new Date(Date.now() - periodMs)),
    [sleepLogs, periodMs]
  );

  const periodBreathing = useMemo(() =>
    breathingSessions.filter((e) => new Date(e.created_at) > new Date(Date.now() - periodMs)),
    [breathingSessions, periodMs]
  );

  const periodGames = useMemo(() =>
    gameScores.filter((e) => new Date(e.created_at) > new Date(Date.now() - periodMs)),
    [gameScores, periodMs]
  );

  const totalBreathingSeconds = periodBreathing.reduce((s, e) => s + e.duration_seconds, 0);
  const breathingMinutes = Math.floor(totalBreathingSeconds / 60);
  const breathingSecs = totalBreathingSeconds % 60;

  const gameNames: Record<string, string> = {
    memory: 'Memory Match',
    reaction: 'Quick Tap',
    bubbles: 'Bubble Pop',
    colorMatch: 'Color Match',
    breathCount: 'Breath Count',
    gratitude: 'Gratitude Garden',
  };

  const gamesPlayed = periodGames.length;
  const gameFeelings = periodGames.filter((g) => g.post_game_feeling);
  const feelingCounts: Record<string, number> = {};
  gameFeelings.forEach((g) => {
    const feeling = g.post_game_feeling!;
    feelingCounts[feeling] = (feelingCounts[feeling] ?? 0) + 1;
  });

  const avgMood = periodMoods.length > 0
    ? (periodMoods.reduce((s, e) => s + e.mood_score, 0) / periodMoods.length).toFixed(1)
    : '—';
  const avgSleep = periodSleep.length > 0
    ? (periodSleep.reduce((s, e) => s + e.quality, 0) / periodSleep.length).toFixed(1)
    : '—';

  const bestMood = periodMoods.length > 0
    ? Math.max(...periodMoods.map((e) => e.mood_score))
    : 0;
  const worstMood = periodMoods.length > 0
    ? Math.min(...periodMoods.map((e) => e.mood_score))
    : 0;

  const checkInRate = periodMoods.length > 0
    ? Math.round((periodMoods.length / periodDays[period]) * 100)
    : 0;

  const emotionCounts: Record<string, number> = {};
  periodMoods.forEach((e) => e.emotions.forEach((em) => { emotionCounts[em] = (emotionCounts[em] ?? 0) + 1; }));
  const topEmotions = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);

  // Mood distribution
  const moodDistribution = [1, 2, 3, 4, 5].map((score) => ({
    score,
    level: MOOD_LEVELS[score - 1],
    count: periodMoods.filter((e) => e.mood_score === score).length,
  }));

  // Chart data depends on period
  const chartData = useMemo(() => {
    if (period === 'weekly') {
      const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
      const labels: { label: string; score: number; emoji: string }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const entry = moodEntries.find((e) => new Date(e.created_at).toDateString() === d.toDateString());
        labels.push({
          label: weekDays[d.getDay()],
          score: entry ? entry.mood_score : 0,
          emoji: entry ? MOOD_LEVELS[entry.mood_score - 1].emoji : '',
        });
      }
      return labels;
    }

    if (period === 'monthly') {
      const labels: { label: string; score: number; emoji: string }[] = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayEntries = moodEntries.filter((e) => new Date(e.created_at).toDateString() === d.toDateString());
        const avgScore = dayEntries.length > 0
          ? Math.round(dayEntries.reduce((s, e) => s + e.mood_score, 0) / dayEntries.length)
          : 0;
        labels.push({
          label: d.getDate().toString(),
          score: avgScore,
          emoji: avgScore > 0 ? MOOD_LEVELS[avgScore - 1].emoji : '',
        });
      }
      return labels;
    }

    // yearly — group by month
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const labels: { label: string; score: number; emoji: string }[] = [];
    for (let i = 11; i >= 0; i--) {
      const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEntries = moodEntries.filter((e) => {
        const ed = new Date(e.created_at);
        return ed.getMonth() === m.getMonth() && ed.getFullYear() === m.getFullYear();
      });
      const avgScore = monthEntries.length > 0
        ? Math.round(monthEntries.reduce((s, e) => s + e.mood_score, 0) / monthEntries.length)
        : 0;
      labels.push({
        label: months[m.getMonth()],
        score: avgScore,
        emoji: avgScore > 0 ? MOOD_LEVELS[avgScore - 1].emoji : '',
      });
    }
    return labels;
  }, [period, moodEntries]);

  // Sleep quality distribution for the period
  const sleepDistribution = [1, 2, 3, 4, 5].map((q) => ({
    quality: q,
    label: ['Poor', 'Fair', 'Okay', 'Good', 'Excellent'][q - 1],
    emoji: ['😣', '😣', '😐', '😊', '😴'][q - 1],
    count: periodSleep.filter((e) => e.quality === q).length,
  }));

  const maxBar = 5;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const periodTitle = period === 'weekly' ? 'This Week' : period === 'monthly' ? 'This Month' : 'This Year';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100/50 pb-8">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-slate-800">Reports & Insights</h1>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-5 py-6 space-y-4">
        <div className="flex gap-1 p-1 bg-slate-100 rounded-2xl">
          {(['weekly', 'monthly', 'yearly'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all ${
                period === p ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard icon={<Smile className="w-5 h-5" />} label={`Avg Mood`} value={avgMood} color="from-amber-400 to-orange-500" />
          <StatCard icon={<Moon className="w-5 h-5" />} label="Avg Sleep" value={avgSleep} color="from-indigo-400 to-blue-500" />
          <StatCard icon={<Calendar className="w-5 h-5" />} label="Check-ins" value={periodMoods.length.toString()} color="from-teal-400 to-emerald-500" />
          <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Consistency" value={`${checkInRate}%`} color="from-rose-400 to-pink-500" />
        </div>

        {/* Best / worst mood */}
        {periodMoods.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-xl">
                {MOOD_LEVELS[bestMood - 1]?.emoji}
              </div>
              <div>
                <p className="text-xs text-slate-400">Best mood</p>
                <p className={`font-bold text-sm ${MOOD_LEVELS[bestMood - 1]?.color}`}>{MOOD_LEVELS[bestMood - 1]?.label}</p>
              </div>
            </div>
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 flex items-center justify-center text-xl">
                {MOOD_LEVELS[worstMood - 1]?.emoji}
              </div>
              <div>
                <p className="text-xs text-slate-400">Lowest mood</p>
                <p className={`font-bold text-sm ${MOOD_LEVELS[worstMood - 1]?.color}`}>{MOOD_LEVELS[worstMood - 1]?.label}</p>
              </div>
            </div>
          </div>
        )}

        {/* Mood trend chart */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-slate-400" /> Mood Trend — {periodTitle}
          </h3>
          <div className="flex items-end justify-between gap-1 h-40">
            {chartData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                <span className="text-xs">{d.emoji}</span>
                <div className="flex-1 w-full flex items-end">
                  <div
                    className={`w-full rounded-t-md transition-all ${d.score > 0 ? MOOD_LEVELS[d.score - 1].bg : 'bg-slate-100'}`}
                    style={{ height: d.score > 0 ? `${(d.score / maxBar) * 100}%` : '3px' }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 font-medium truncate">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mood distribution */}
        {periodMoods.length > 0 && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm mb-4">Mood Distribution — {periodTitle}</h3>
            <div className="space-y-2.5">
              {moodDistribution.map((d) => (
                <div key={d.score} className="flex items-center gap-3">
                  <span className="text-lg w-7 text-center">{d.level.emoji}</span>
                  <span className={`text-xs font-medium ${d.level.color} w-20 truncate`}>{d.level.label}</span>
                  <div className="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${d.level.bg} rounded-full flex items-center justify-end pr-2 transition-all`}
                      style={{ width: `${periodMoods.length > 0 ? (d.count / periodMoods.length) * 100 : 0}%` }}
                    >
                      {d.count > 0 && <span className={`text-xs font-semibold ${d.level.color}`}>{d.count}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sleep quality distribution */}
        {periodSleep.length > 0 && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
              <Moon className="w-4 h-4 text-slate-400" /> Sleep Quality — {periodTitle}
            </h3>
            <div className="space-y-2.5">
              {sleepDistribution.filter((s) => s.count > 0).map((s) => (
                <div key={s.quality} className="flex items-center gap-3">
                  <span className="text-lg w-7 text-center">{s.emoji}</span>
                  <span className="text-xs font-medium text-slate-500 w-20 truncate">{s.label}</span>
                  <div className="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-400 to-blue-500 rounded-full flex items-center justify-end pr-2 transition-all"
                      style={{ width: `${(s.count / periodSleep.length) * 100}%` }}
                    >
                      <span className="text-xs text-white font-semibold">{s.count}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Activity tracking */}
        {(periodBreathing.length > 0 || gamesPlayed > 0) && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm mb-4">Your Activities — {periodTitle}</h3>
            <div className="space-y-3">
              {periodBreathing.length > 0 && (
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-sky-50 border border-sky-100">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 flex items-center justify-center text-white shrink-0">
                    <Wind className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-700">Breathing Exercises</p>
                    <p className="text-xs text-slate-400">
                      {periodBreathing.length} session{periodBreathing.length !== 1 ? 's' : ''} · {breathingMinutes}m {breathingSecs}s total
                    </p>
                  </div>
                </div>
              )}
              {gamesPlayed > 0 && (
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-pink-50 border border-pink-100">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white shrink-0">
                    <Gamepad2 className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-700">Games Played</p>
                    <p className="text-xs text-slate-400">
                      {gamesPlayed} game{gamesPlayed !== 1 ? 's' : ''} · {gameFeelings.length} with feeling check-in{gameFeelings.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Post-game feelings */}
        {gameFeelings.length > 0 && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-slate-400" /> How Games Made You Feel — {periodTitle}
            </h3>
            <div className="space-y-2.5">
              {Object.entries(feelingCounts).sort((a, b) => b[1] - a[1]).map(([feeling, count]) => (
                <div key={feeling} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-600 capitalize w-28 truncate">{feeling}</span>
                  <div className="flex-1 h-6 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-pink-400 to-rose-400 rounded-full flex items-center justify-end pr-2 transition-all"
                      style={{ width: `${(count / gameFeelings.length) * 100}%` }}
                    >
                      <span className="text-xs text-white font-semibold">{count}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {gameFeelings.slice(0, 5).map((g) => (
                <div key={g.id} className="flex items-start gap-2 p-3 rounded-xl bg-slate-50">
                  <span className="text-xs font-semibold text-slate-400 w-24 shrink-0">{gameNames[g.game_name] ?? g.game_name}</span>
                  <span className="text-xs text-slate-600 flex-1">{g.post_game_feeling}</span>
                  <span className="text-[10px] text-slate-300 shrink-0">{new Date(g.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top emotions */}
        {topEmotions.length > 0 && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm mb-4">Most Common Emotions — {periodTitle}</h3>
            <div className="space-y-2">
              {topEmotions.map(([emotion, count]) => (
                <div key={emotion} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-600 capitalize w-24 truncate">{emotion}</span>
                  <div className="flex-1 h-6 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 rounded-full flex items-center justify-end pr-2 transition-all"
                      style={{ width: `${(count / topEmotions[0][1]) * 100}%` }}
                    >
                      <span className="text-xs text-white font-semibold">{count}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <h3 className="font-bold text-slate-800 text-sm mb-4">Summary — {periodTitle}</h3>
          <div className="space-y-3">
            <SummaryRow icon={<Calendar className="w-4 h-4 text-slate-400" />} label="Mood check-ins" value={periodMoods.length.toString()} />
            <SummaryRow icon={<Moon className="w-4 h-4 text-slate-400" />} label="Sleep logs" value={periodSleep.length.toString()} />
            <SummaryRow icon={<TrendingUp className="w-4 h-4 text-slate-400" />} label="Check-in consistency" value={`${checkInRate}%`} />
            <SummaryRow icon={<Wind className="w-4 h-4 text-slate-400" />} label="Breathing sessions" value={periodBreathing.length.toString()} />
            <SummaryRow icon={<Gamepad2 className="w-4 h-4 text-slate-400" />} label="Games played" value={gamesPlayed.toString()} />
            <SummaryRow icon={<Smile className="w-4 h-4 text-slate-400" />} label="Unique emotions tracked" value={Object.keys(emotionCounts).length.toString()} />
          </div>
        </div>

        {periodMoods.length === 0 && periodSleep.length === 0 && (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📊</div>
            <p className="text-slate-400 text-sm">No data for this period yet.</p>
            <p className="text-slate-300 text-xs mt-1">Start checking in your mood to see insights here!</p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
      <div className={`w-9 h-9 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center text-white mb-2`}>
        {icon}
      </div>
      <p className="text-xl font-bold text-slate-800">{value}</p>
      <p className="text-xs text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}

function SummaryRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-sm text-slate-500">{label}</span>
      </div>
      <span className="text-sm font-bold text-slate-700">{value}</span>
    </div>
  );
}
