import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { showToast } from '@/lib/toast';
import type { DiaryEntry } from '@/lib/types';
import { ArrowLeft, Plus, Trash2, X } from 'lucide-react';

interface Props {
  onBack: () => void;
}

export default function Diary({ onBack }: Props) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [moodTag, setMoodTag] = useState('');
  const [saving, setSaving] = useState(false);

  const moodTags = ['😊 Happy', '😌 Calm', '😔 Sad', '😤 Stressed', '🤔 Reflective', '🙏 Grateful'];

  useEffect(() => {
    if (!user) return;
    supabase
      .from('diary_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => {
        if (data) setEntries(data as DiaryEntry[]);
        setLoading(false);
      });
  }, [user]);

  async function save() {
    if (!user || !content.trim()) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('diary_entries')
      .insert({ user_id: user.id, title: title.trim() || 'Untitled', content: content.trim(), mood_tag: moodTag })
      .select()
      .maybeSingle();
    setSaving(false);
    if (error) {
      showToast('Could not save entry.', 'error');
    } else if (data) {
      setEntries((prev) => [data as DiaryEntry, ...prev]);
      showToast('Entry saved!', 'success');
      setWriting(false);
      setTitle('');
      setContent('');
      setMoodTag('');
    }
  }

  async function deleteEntry(id: string) {
    const { error } = await supabase.from('diary_entries').delete().eq('id', id);
    if (!error) {
      setEntries((prev) => prev.filter((e) => e.id !== id));
      showToast('Entry deleted', 'info');
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-emerald-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-slate-800">Journal</h1>
          </div>
          {!writing && (
            <button
              onClick={() => setWriting(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600"
            >
              <Plus className="w-4 h-4" /> New Entry
            </button>
          )}
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-6">
        {writing && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 mb-4 animate-scaleIn">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-800">New Entry</h2>
              <button onClick={() => setWriting(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-700 outline-none focus:border-teal-400 mb-3"
            />
            <div className="flex flex-wrap gap-2 mb-3">
              {moodTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setMoodTag(moodTag === tag ? '' : tag)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    moodTag === tag ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your thoughts..."
              rows={8}
              maxLength={5000}
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-teal-400 resize-none"
            />
            <button
              onClick={save}
              disabled={!content.trim() || saving}
              className="w-full mt-4 py-3.5 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-semibold text-sm shadow-lg shadow-teal-200 disabled:opacity-40"
            >
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : entries.length === 0 && !writing ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">📖</div>
            <p className="text-slate-400 text-sm">No journal entries yet.</p>
            <p className="text-slate-300 text-xs mt-1">Start writing to reflect on your day.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((e) => (
              <div key={e.id} className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 animate-fadeIn">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-800 text-sm">{e.title}</h3>
                      {e.mood_tag && <span className="text-xs px-2 py-0.5 rounded-full bg-teal-50 text-teal-600">{e.mood_tag}</span>}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {new Date(e.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <button onClick={() => deleteEntry(e.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-300 hover:text-rose-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-slate-600 mt-3 whitespace-pre-wrap">{e.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
