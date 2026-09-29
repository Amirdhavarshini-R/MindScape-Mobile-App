import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useMoodData } from '@/lib/useMoodData';
import { MOOD_LEVELS, EMOTION_TAGS } from '@/lib/types';
import { showToast } from '@/lib/toast';
import { checkSadStreakActions, getHappyJournalEntries, consumeSupportAlert } from '@/lib/moodStreak';
import type { DiaryEntry, MoodEntry } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Check, ChevronRight, BookOpen, X, TrendingUp, TrendingDown, Minus, Wind, Gamepad2, BookOpen as BookIcon, Heart } from 'lucide-react';

interface Props {
  onBack: () => void;
}

interface Question {
  id: string;
  text: string;
  options: { label: string; value: number }[];
}

const ALL_QUESTIONS: Question[] = [
  {
    id: 'energy',
    text: 'How would you rate your energy level today?',
    options: [
      { label: 'Completely drained', value: 1 },
      { label: 'A bit low', value: 2 },
      { label: 'Moderate', value: 3 },
      { label: 'Fairly energetic', value: 4 },
      { label: 'Bursting with energy', value: 5 },
    ],
  },
  {
    id: 'optimism',
    text: 'How optimistic do you feel about the day ahead?',
    options: [
      { label: 'Very pessimistic', value: 1 },
      { label: 'Somewhat worried', value: 2 },
      { label: 'Neutral', value: 3 },
      { label: 'Hopeful', value: 4 },
      { label: 'Very excited', value: 5 },
    ],
  },
  {
    id: 'social',
    text: 'How connected do you feel to others right now?',
    options: [
      { label: 'Very isolated', value: 1 },
      { label: 'A bit lonely', value: 2 },
      { label: 'Neutral', value: 3 },
      { label: 'Fairly connected', value: 4 },
      { label: 'Deeply connected', value: 5 },
    ],
  },
  {
    id: 'stress',
    text: 'How stressed or overwhelmed do you feel?',
    options: [
      { label: 'Extremely stressed', value: 1 },
      { label: 'Quite stressed', value: 2 },
      { label: 'Some tension', value: 3 },
      { label: 'Mostly calm', value: 4 },
      { label: 'Very peaceful', value: 5 },
    ],
  },
  {
    id: 'sleep_quality',
    text: 'How well did you sleep last night?',
    options: [
      { label: 'Barely slept', value: 1 },
      { label: 'Poorly', value: 2 },
      { label: 'Okay', value: 3 },
      { label: 'Well', value: 4 },
      { label: 'Excellent', value: 5 },
    ],
  },
  {
    id: 'motivation',
    text: 'How motivated do you feel to tackle your day?',
    options: [
      { label: 'No motivation at all', value: 1 },
      { label: 'Struggling to get going', value: 2 },
      { label: 'Somewhat motivated', value: 3 },
      { label: 'Motivated', value: 4 },
      { label: 'Highly driven', value: 5 },
    ],
  },
  {
    id: 'enjoyment',
    text: 'How much have you enjoyed today so far?',
    options: [
      { label: 'Not at all', value: 1 },
      { label: 'A little', value: 2 },
      { label: 'It\'s been okay', value: 3 },
      { label: 'Quite enjoyable', value: 4 },
      { label: 'A wonderful day', value: 5 },
    ],
  },
  {
    id: 'clarity',
    text: 'How clear and focused does your mind feel?',
    options: [
      { label: 'Very foggy', value: 1 },
      { label: 'Somewhat clouded', value: 2 },
      { label: 'Moderate', value: 3 },
      { label: 'Fairly clear', value: 4 },
      { label: 'Crystal clear', value: 5 },
    ],
  },
  {
    id: 'appetite',
    text: 'How is your appetite and eating pattern today?',
    options: [
      { label: 'No appetite at all', value: 1 },
      { label: 'Poor', value: 2 },
      { label: 'Normal', value: 3 },
      { label: 'Good', value: 4 },
      { label: 'Healthy and strong', value: 5 },
    ],
  },
  {
    id: 'self_worth',
    text: 'How do you feel about yourself right now?',
    options: [
      { label: 'Very down on myself', value: 1 },
      { label: 'A bit critical', value: 2 },
      { label: 'Neutral', value: 3 },
      { label: 'Pretty good', value: 4 },
      { label: 'Great about myself', value: 5 },
    ],
  },
];

function pickRandomQuestions(): Question[] {
  const shuffled = [...ALL_QUESTIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 6);
}

export default function MoodAssessment({ onBack }: Props) {
  const { user } = useAuth();
  const { addMood, todayMood } = useMoodData(user?.id);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [emotions, setEmotions] = useState<string[]>(todayMood?.emotions ?? []);
  const [note, setNote] = useState(todayMood?.note ?? '');
  const [saving, setSaving] = useState(false);
  const [calculatedScore, setCalculatedScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [happyEntries, setHappyEntries] = useState<DiaryEntry[]>([]);
  const [showHappyJournal, setShowHappyJournal] = useState(false);
  const [showSupportAlert, setShowSupportAlert] = useState(false);
  const [recentEntries, setRecentEntries] = useState<MoodEntry[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('mood_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (data) setRecentEntries(data as MoodEntry[]);
      });
  }, [user]);

  const insights = useMemo(() => {
    if (calculatedScore === 0 || recentEntries.length === 0) return null;

    const priorEntries = recentEntries.filter(
      (e) => new Date(e.created_at).toDateString() !== new Date().toDateString()
    );
    const last7 = priorEntries.slice(0, 7);
    const avg7 = last7.length > 0 ? last7.reduce((s, e) => s + e.mood_score, 0) / last7.length : null;
    const trend: 'up' | 'down' | 'same' = avg7 !== null
      ? calculatedScore > avg7 + 0.5 ? 'up' : calculatedScore < avg7 - 0.5 ? 'down' : 'same'
      : 'same';

    const lastEntry = priorEntries[0] ?? null;
    const dayOverDay: 'up' | 'down' | 'same' | null = lastEntry
      ? calculatedScore > lastEntry.mood_score ? 'up' : calculatedScore < lastEntry.mood_score ? 'down' : 'same'
      : null;

    const checkInCount = recentEntries.length;
    const streak: number = (() => {
      let s = 0;
      const today = new Date();
      for (let i = 0; i < 365; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const has = recentEntries.some((e) => new Date(e.created_at).toDateString() === d.toDateString());
        if (has) s++;
        else if (i > 0) break;
      }
      return s;
    })();

    const emotionCounts: Record<string, number> = {};
    recentEntries.forEach((e) => e.emotions.forEach((em) => { emotionCounts[em] = (emotionCounts[em] ?? 0) + 1; }));
    const topEmotions = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([e]) => e);

    const suggestions: { icon: React.ReactNode; text: string; color: string }[] = [];
    if (calculatedScore <= 2) {
      suggestions.push({ icon: <Wind className="w-4 h-4" />, text: 'Try a 2-minute breathing exercise to help ground yourself.', color: 'from-sky-400 to-blue-500' });
      suggestions.push({ icon: <BookIcon className="w-4 h-4" />, text: 'Writing down how you feel can lighten the load.', color: 'from-teal-400 to-emerald-500' });
      suggestions.push({ icon: <Heart className="w-4 h-4" />, text: 'Reach out to someone in your support circle.', color: 'from-rose-400 to-pink-500' });
    } else if (calculatedScore === 3) {
      suggestions.push({ icon: <Gamepad2 className="w-4 h-4" />, text: 'A quick mini-game can give your mood a gentle boost.', color: 'from-pink-400 to-rose-500' });
      suggestions.push({ icon: <Wind className="w-4 h-4" />, text: 'A few calming breaths could help you settle.', color: 'from-sky-400 to-blue-500' });
    } else {
      suggestions.push({ icon: <BookIcon className="w-4 h-4" />, text: 'You\'re feeling great — a perfect time to journal what\'s going well.', color: 'from-teal-400 to-emerald-500' });
      suggestions.push({ icon: <Gamepad2 className="w-4 h-4" />, text: 'Channel your positive energy into a fun game!', color: 'from-pink-400 to-rose-500' });
    }

    return { avg7, trend, dayOverDay, checkInCount, streak, topEmotions, suggestions };
  }, [calculatedScore, recentEntries]);

  const questions = useMemo(() => pickRandomQuestions(), []);
  const currentQ = questions[step];
  const totalSteps = questions.length;

  function answer(value: number) {
    const newAnswers = { ...answers, [currentQ.id]: value };
    setAnswers(newAnswers);
    setTimeout(() => {
      if (step < totalSteps - 1) {
        setStep(step + 1);
      } else {
        const avg = Math.round(
          Object.values(newAnswers).reduce((s, v) => s + v, 0) / totalSteps
        );
        setCalculatedScore(Math.max(1, Math.min(5, avg)));
        setShowResult(true);
      }
    }, 250);
  }

  function toggleEmotion(e: string) {
    setEmotions((prev) => (prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]));
  }

  async function save() {
    if (calculatedScore === 0) return;
    setSaving(true);
    const result = await addMood(calculatedScore, emotions, note);
    setSaving(false);
    if (!result || result.error) {
      showToast('Could not save mood. Try again.', 'error');
      return;
    }
    showToast('Mood saved!', 'success');

    // Check sad streak actions after saving — fetch fresh entries to include the new one
    if (user) {
      const { data: freshEntries } = await supabase
        .from('mood_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(90);
      const allEntries = (freshEntries ?? []) as MoodEntry[];
      await checkSadStreakActions(user.id, allEntries);
      const happy = getHappyJournalEntries();
      if (happy && happy.length > 0) {
        setHappyEntries(happy);
        setShowHappyJournal(true);
      }
      if (consumeSupportAlert()) {
        setShowSupportAlert(true);
      }
    }

    onBack();
  }

  const resultLevel = calculatedScore > 0 ? MOOD_LEVELS[calculatedScore - 1] : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-slate-800">Mood Check-In</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-6">
        {!showResult && (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-slate-400">
                Question {step + 1} of {totalSteps}
              </p>
              <p className="text-xs text-slate-300">{Math.round((step / totalSteps) * 100)}%</p>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-6">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-300"
                style={{ width: `${(step / totalSteps) * 100}%` }}
              />
            </div>

            <div key={currentQ.id} className="animate-fadeIn">
              <h2 className="text-xl font-bold text-slate-800 mb-2">{currentQ.text}</h2>
              <div className="space-y-2.5 mt-6">
                {currentQ.options.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => answer(opt.value)}
                    className={`w-full p-4 rounded-2xl border-2 transition-all text-left flex items-center justify-between ${
                      answers[currentQ.id] === opt.value
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-slate-200 bg-white hover:border-amber-300'
                    }`}
                  >
                    <span className="text-sm font-medium text-slate-700">{opt.label}</span>
                    {answers[currentQ.id] === opt.value && (
                      <Check className="w-5 h-5 text-amber-500" />
                    )}
                  </button>
                ))}
              </div>
              {step > 0 && (
                <button
                  onClick={() => setStep(step - 1)}
                  className="mt-4 text-sm text-slate-400 hover:text-slate-600 flex items-center gap-1"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              )}
            </div>
          </>
        )}

        {showResult && resultLevel && (
          <div className="animate-fadeIn text-center">
            <div className={`rounded-3xl ${resultLevel.bg} p-8 mb-4`}>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Based on your answers</p>
              <div className="text-6xl mb-3 animate-scaleIn">{resultLevel.emoji}</div>
              <h2 className={`text-2xl font-bold ${resultLevel.color}`}>{resultLevel.label}</h2>
              <p className="text-sm text-slate-400 mt-2">
                Your mood score: {calculatedScore}/5
              </p>
            </div>

            {/* Insights panel */}
            {insights && (
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 text-left mt-4 animate-fadeIn">
                <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-500" /> Your Insights
                </h3>

                {/* Trend comparison */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="bg-slate-50 rounded-2xl p-3 text-center">
                    {insights.dayOverDay === 'up' && <TrendingUp className="w-5 h-5 text-emerald-500 mx-auto mb-1" />}
                    {insights.dayOverDay === 'down' && <TrendingDown className="w-5 h-5 text-rose-500 mx-auto mb-1" />}
                    {insights.dayOverDay === 'same' && <Minus className="w-5 h-5 text-slate-400 mx-auto mb-1" />}
                    {insights.dayOverDay === null && <Minus className="w-5 h-5 text-slate-300 mx-auto mb-1" />}
                    <p className="text-xs text-slate-400">vs yesterday</p>
                    <p className={`text-sm font-bold ${
                      insights.dayOverDay === 'up' ? 'text-emerald-600' :
                      insights.dayOverDay === 'down' ? 'text-rose-600' : 'text-slate-500'
                    }`}>
                      {insights.dayOverDay === 'up' ? 'Better' : insights.dayOverDay === 'down' ? 'Lower' : insights.dayOverDay === 'same' ? 'Same' : 'New'}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-3 text-center">
                    {insights.trend === 'up' && <TrendingUp className="w-5 h-5 text-emerald-500 mx-auto mb-1" />}
                    {insights.trend === 'down' && <TrendingDown className="w-5 h-5 text-rose-500 mx-auto mb-1" />}
                    {insights.trend === 'same' && <Minus className="w-5 h-5 text-slate-400 mx-auto mb-1" />}
                    <p className="text-xs text-slate-400">vs 7-day avg</p>
                    <p className={`text-sm font-bold ${
                      insights.trend === 'up' ? 'text-emerald-600' :
                      insights.trend === 'down' ? 'text-rose-600' : 'text-slate-500'
                    }`}>
                      {insights.avg7 !== null ? insights.avg7.toFixed(1) : '—'}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-3 text-center">
                    <div className="text-lg font-bold text-amber-500 mb-0.5">{insights.streak}</div>
                    <p className="text-xs text-slate-400">day streak</p>
                    <p className="text-xs text-slate-300">{insights.checkInCount} total</p>
                  </div>
                </div>

                {/* Top emotions */}
                {insights.topEmotions.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-slate-400 mb-2">Most tracked emotions recently</p>
                    <div className="flex flex-wrap gap-1.5">
                      {insights.topEmotions.map((em) => (
                        <span key={em} className="px-3 py-1.5 rounded-full bg-amber-50 text-amber-600 text-xs font-medium capitalize border border-amber-100">
                          {em}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Personalized suggestions */}
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-2">Suggested for you right now</p>
                  <div className="space-y-2">
                    {insights.suggestions.map((s, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                        <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-white shrink-0`}>
                          {s.icon}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed flex-1">{s.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 text-left mt-4">
              <h3 className="font-bold text-slate-800 text-sm mb-3">What emotions resonate with you?</h3>
              <p className="text-xs text-slate-400 mb-4">Select all that apply.</p>
              <div className="flex flex-wrap gap-2">
                {EMOTION_TAGS.map((e) => (
                  <button
                    key={e}
                    onClick={() => toggleEmotion(e)}
                    className={`px-4 py-2.5 rounded-full text-sm font-medium capitalize transition-all ${
                      emotions.includes(e)
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-white text-slate-500 border border-slate-200 hover:border-amber-300'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>

              <h3 className="font-bold text-slate-800 text-sm mb-3 mt-6">Anything on your mind?</h3>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Today I felt..."
                rows={4}
                maxLength={500}
                className="w-full p-4 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 resize-none"
              />
              <p className="text-xs text-slate-300 mt-1 text-right">{note.length}/500</p>

              <button
                onClick={save}
                disabled={saving}
                className="w-full mt-4 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold text-sm shadow-lg shadow-amber-200 hover:shadow-xl flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <><Check className="w-4 h-4" /> Save Mood</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Happy journal modal — shown when user has been sad for 3+ check-ins */}
      {showHappyJournal && happyEntries.length > 0 && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-6 animate-fadeIn" onClick={() => setShowHappyJournal(false)}>
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleIn max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-teal-500" />
                <h3 className="font-bold text-slate-800 text-sm">A Memory From a Happy Day</h3>
              </div>
              <button onClick={() => setShowHappyJournal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">You've been having a tough time lately. Here's something you wrote when you were feeling happy — a reminder that joy always comes back.</p>
            <div className="space-y-3">
              {happyEntries.map((e) => (
                <div key={e.id} className="bg-teal-50 rounded-2xl p-4 border border-teal-100">
                  <h4 className="font-bold text-slate-800 text-sm">{e.title}</h4>
                  <p className="text-xs text-slate-300 mt-0.5">{new Date(e.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-4">{e.content}</p>
                </div>
              ))}
            </div>
            <button onClick={() => setShowHappyJournal(false)} className="w-full mt-4 py-3 rounded-2xl bg-teal-500 text-white font-semibold text-sm hover:bg-teal-600">
              Thank you, I needed that
            </button>
          </div>
        </div>
      )}

      {/* Support alert confirmation modal */}
      {showSupportAlert && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-6 animate-fadeIn" onClick={() => setShowSupportAlert(false)}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 text-sm">Support Circle Notified</h3>
              <button onClick={() => setShowSupportAlert(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-500">You've been feeling low for a while, so we've reached out to your primary support contact with a message letting them know you could use a little extra care right now.</p>
            <button onClick={() => setShowSupportAlert(false)} className="w-full mt-4 py-3 rounded-2xl bg-rose-500 text-white font-semibold text-sm hover:bg-rose-600">
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
