import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { showToast } from '@/lib/toast';
import type { SleepLog } from '@/lib/types';
import { ArrowLeft, Moon, Star, Plus, Wind } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const QUALITY_LABELS = ['Poor', 'Fair', 'Okay', 'Good', 'Excellent'];
const QUALITY_EMOJIS = ['😣', '😣', '😐', '😊', '😴'];

export default function SleepAssistant({ onBack }: Props) {
  const { user } = useAuth();
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [bedtime, setBedtime] = useState('');
  const [wakeTime, setWakeTime] = useState('');
  const [quality, setQuality] = useState(3);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'track' | 'tips'>('track');

  useEffect(() => {
    if (!user) return;
    supabase
      .from('sleep_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => { if (data) setLogs(data as SleepLog[]); });
  }, [user]);

  async function save() {
    if (!user) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('sleep_logs')
      .insert({
        user_id: user.id,
        bedtime: bedtime ? new Date(bedtime).toISOString() : null,
        wake_time: wakeTime ? new Date(wakeTime).toISOString() : null,
        quality,
        notes: notes.trim(),
      })
      .select()
      .maybeSingle();
    setSaving(false);
    if (error) {
      showToast('Could not save sleep log.', 'error');
    } else if (data) {
      setLogs((prev) => [data as SleepLog, ...prev]);
      showToast('Sleep logged!', 'success');
      setShowForm(false);
      setBedtime('');
      setWakeTime('');
      setQuality(3);
      setNotes('');
    }
  }

  const avgQuality = logs.length > 0 ? (logs.reduce((s, e) => s + e.quality, 0) / logs.length).toFixed(1) : '—';

  const tips = [
    { title: 'Consistent Schedule', desc: 'Go to bed and wake up at the same time every day, even on weekends.', icon: '⏰' },
    { title: 'Screen Wind-Down', desc: 'Avoid screens 30 minutes before bed — the blue light disrupts melatonin.', icon: '📵' },
    { title: 'Cool & Dark Room', desc: 'Keep your bedroom cool (60-67°F) and as dark as possible.', icon: '🌙' },
    { title: 'No Late Caffeine', desc: 'Avoid caffeine after 2 PM — it can stay in your system for 6+ hours.', icon: '☕' },
    { title: 'Relaxation Ritual', desc: 'Try the 4-7-8 breathing technique or a body scan before sleep.', icon: '🌬️' },
    { title: 'Limit Naps', desc: 'Keep naps under 30 minutes and before 3 PM to avoid disrupting night sleep.', icon: '😴' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-slate-800">Sleep Assistant</h1>
          </div>
          {!showForm && activeTab === 'track' && (
            <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-500 text-white text-sm font-semibold hover:bg-indigo-600">
              <Plus className="w-4 h-4" /> Log Sleep
            </button>
          )}
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-6">
        <div className="flex gap-1 p-1 bg-slate-100 rounded-2xl mb-6">
          {(['track', 'tips'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'
              }`}
            >
              {t === 'track' ? 'Sleep Tracker' : 'Sleep Tips'}
            </button>
          ))}
        </div>

        {activeTab === 'track' && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-400 to-blue-500 flex items-center justify-center text-white mb-3">
                  <Moon className="w-5 h-5" />
                </div>
                <p className="text-2xl font-bold text-slate-800">{avgQuality}</p>
                <p className="text-xs text-slate-400">Avg quality (5)</p>
              </div>
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-400 to-slate-600 flex items-center justify-center text-white mb-3">
                  <Star className="w-5 h-5" />
                </div>
                <p className="text-2xl font-bold text-slate-800">{logs.length}</p>
                <p className="text-xs text-slate-400">Logs recorded</p>
              </div>
            </div>

            {showForm && (
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 mb-4 animate-scaleIn">
                <h3 className="font-bold text-slate-800 text-sm mb-4">Log Last Night's Sleep</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-400">Bedtime</label>
                      <input type="datetime-local" value={bedtime} onChange={(e) => setBedtime(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-indigo-400" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-400">Wake Time</label>
                      <input type="datetime-local" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-indigo-400" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400">Sleep Quality</label>
                    <div className="flex gap-2 mt-1.5">
                      {[1, 2, 3, 4, 5].map((q) => (
                        <button
                          key={q}
                          onClick={() => setQuality(q)}
                          className={`flex-1 py-2.5 rounded-xl text-sm transition-all ${
                            quality === q ? 'bg-indigo-500 text-white font-semibold' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                          }`}
                        >
                          {QUALITY_EMOJIS[q - 1]}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 text-center">{QUALITY_LABELS[quality - 1]}</p>
                  </div>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any notes about your sleep?"
                    rows={3}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-indigo-400 resize-none"
                  />
                  <div className="flex gap-3">
                    <button onClick={() => setShowForm(false)} className="flex-1 py-3 rounded-2xl border border-slate-200 text-slate-500 font-semibold text-sm hover:bg-slate-50">
                      Cancel
                    </button>
                    <button onClick={save} disabled={saving} className="flex-1 py-3 rounded-2xl bg-indigo-500 text-white font-semibold text-sm hover:bg-indigo-600 disabled:opacity-50">
                      {saving ? 'Saving...' : 'Save Log'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {logs.length === 0 && !showForm ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">😴</div>
                <p className="text-slate-400 text-sm">No sleep logs yet.</p>
                <p className="text-slate-300 text-xs mt-1">Start tracking your sleep quality.</p>
              </div>
            ) : (
              <div className="space-y-2">
    {logs.map((log) => {
              let durationStr = '';
              if (log.bedtime && log.wake_time) {
                const diff = new Date(log.wake_time).getTime() - new Date(log.bedtime).getTime();
                if (diff > 0) {
                  const hrs = Math.floor(diff / 3600000);
                  const mins = Math.floor((diff % 3600000) / 60000);
                  durationStr = `${hrs}h ${mins}m`;
                }
              }
              const bedTimeStr = log.bedtime ? new Date(log.bedtime).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }) : '';
              const wakeTimeStr = log.wake_time ? new Date(log.wake_time).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }) : '';
              return (
                <div key={log.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-3 animate-fadeIn">
                  <span className="text-2xl">{QUALITY_EMOJIS[log.quality - 1]}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-700">{QUALITY_LABELS[log.quality - 1]}</p>
                    <p className="text-xs text-slate-300">
                      {new Date(log.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                    </p>
                    {(bedTimeStr || wakeTimeStr) && (
                      <p className="text-xs text-indigo-500 font-medium mt-0.5">
                        {bedTimeStr && wakeTimeStr ? `${bedTimeStr} → ${wakeTimeStr}` : bedTimeStr || wakeTimeStr}
                        {durationStr && <span className="text-slate-400 font-normal"> ({durationStr})</span>}
                      </p>
                    )}
                    {log.notes && <p className="text-xs text-slate-400 mt-1">{log.notes}</p>}
                  </div>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={`w-3 h-3 ${s <= log.quality ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                    ))}
                  </div>
                </div>
              );
            })}
              </div>
            )}
          </>
        )}

        {activeTab === 'tips' && (
          <div className="space-y-3">
            <div className="bg-gradient-to-br from-indigo-500 to-blue-500 rounded-3xl p-5 text-white shadow-lg mb-4">
              <div className="flex items-center gap-3">
                <Wind className="w-8 h-8" />
                <div>
                  <h2 className="font-bold text-lg">Sleep Better Tonight</h2>
                  <p className="text-sm text-white/80">Tips backed by sleep science</p>
                </div>
              </div>
            </div>
            {tips.map((tip) => (
              <div key={tip.title} className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 flex items-start gap-3 animate-fadeIn">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 flex items-center justify-center text-2xl shrink-0">
                  {tip.icon}
                </div>
                <div>
                  <p className="font-bold text-slate-800 text-sm">{tip.title}</p>
                  <p className="text-xs text-slate-400 mt-1">{tip.desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
