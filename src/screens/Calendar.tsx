import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { MOOD_LEVELS, type MoodEntry } from '@/lib/types';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  onBack: () => void;
}

export default function Calendar({ onBack }: Props) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (!user) return;
    supabase
      .from('mood_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => { if (data) setEntries(data as MoodEntry[]); });
  }, [user]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const moodForDate = (date: Date): MoodEntry | null => {
    return entries.find((e) => new Date(e.created_at).toDateString() === date.toDateString()) ?? null;
  };

  const selectedEntry = selectedDate ? moodForDate(selectedDate) : null;
  const monthName = currentMonth.toLocaleString('en', { month: 'long', year: 'numeric' });

  const days: (Date | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(new Date(year, month, d));
  while (days.length % 7 !== 0) days.push(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-teal-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-slate-800">Mood Calendar</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-6">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800">{monthName}</h2>
            <div className="flex gap-1">
              <button
                onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-400"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="text-center text-xs font-semibold text-slate-300 py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((date, i) => {
              if (!date) return <div key={i} />;
              const entry = moodForDate(date);
              const level = entry ? MOOD_LEVELS[entry.mood_score - 1] : null;
              const isToday = date.toDateString() === new Date().toDateString();
              const isSelected = selectedDate?.toDateString() === date.toDateString();
              return (
                <button
                  key={i}
                  onClick={() => setSelectedDate(date)}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${
                    isSelected ? 'ring-2 ring-cyan-400' : ''
                  } ${level ? level.bg : 'bg-slate-50'} ${isToday ? 'ring-1 ring-cyan-300' : ''}`}
                >
                  <span className={`text-xs ${level ? level.color : 'text-slate-400'}`}>{date.getDate()}</span>
                  {level && <span className="text-sm leading-none mt-0.5">{level.emoji}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {selectedDate && (
          <div className="mt-4 bg-white rounded-3xl p-5 shadow-sm border border-slate-100 animate-scaleIn">
            <h3 className="font-bold text-slate-800 text-sm">
              {selectedDate.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}
            </h3>
            {selectedEntry ? (
              <div className="mt-3">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{MOOD_LEVELS[selectedEntry.mood_score - 1].emoji}</span>
                  <div>
                    <p className={`font-bold ${MOOD_LEVELS[selectedEntry.mood_score - 1].color}`}>
                      {MOOD_LEVELS[selectedEntry.mood_score - 1].label}
                    </p>
                    {selectedEntry.emotions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedEntry.emotions.map((e) => (
                          <span key={e} className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 capitalize">{e}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {selectedEntry.note && <p className="text-sm text-slate-600 mt-3">{selectedEntry.note}</p>}
              </div>
            ) : (
              <p className="text-sm text-slate-400 mt-2">No mood entry for this day.</p>
            )}
          </div>
        )}

        <div className="mt-4 bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
          <h3 className="font-bold text-slate-800 text-sm mb-3">Mood Legend</h3>
          <div className="grid grid-cols-5 gap-2">
            {MOOD_LEVELS.map((l) => (
              <div key={l.score} className={`flex flex-col items-center gap-1 p-2 rounded-xl ${l.bg}`}>
                <span className="text-xl">{l.emoji}</span>
                <span className={`text-xs font-semibold ${l.color}`}>{l.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
