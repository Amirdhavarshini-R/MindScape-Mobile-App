import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { showToast } from '@/lib/toast';
import { ArrowRight, Check } from 'lucide-react';

const EMOJIS = ['🌿', '🌸', '☀️', '🌙', '🌊', '🍃', '🦋', '🌈', '⚡', '🔥', '💫', '🌳'];

export default function Setup() {
  const { profile, refreshProfile, signOut } = useAuth();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [emoji, setEmoji] = useState(profile?.avatar_emoji ?? '🌿');
  const [reminder, setReminder] = useState(false);
  const [reminderTime, setReminderTime] = useState('09:00');
  const [saving, setSaving] = useState(false);

  async function finish() {
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: name,
        avatar_emoji: emoji,
        daily_reminder: reminder,
        reminder_time: reminderTime,
        onboarding_complete: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile!.id);

    setSaving(false);
    if (error) {
      showToast('Could not save your settings. Please try again.', 'error');
    } else {
      showToast('Welcome to Mindscape!', 'success');
      await refreshProfile();
    }
  }

  const steps = [
    {
      title: 'Welcome to Mindscape',
      desc: 'Let\'s personalize your wellness journey in just a few steps.',
      content: (
        <div className="text-center py-8">
          <div className="text-7xl mb-6 animate-float">🌿</div>
          <p className="text-slate-500 text-sm max-w-xs mx-auto">
            Track your moods, journal your thoughts, play relaxing games, and build healthy habits — all in one place.
          </p>
        </div>
      ),
    },
    {
      title: 'What should we call you?',
      desc: 'Your name helps personalize your experience.',
      content: (
        <div className="py-6">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            maxLength={30}
            className="w-full px-5 py-4 rounded-2xl border border-slate-200 text-lg text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all text-center"
            autoFocus
          />
        </div>
      ),
    },
    {
      title: 'Pick your avatar',
      desc: 'Choose an emoji that represents you.',
      content: (
        <div className="py-6">
          <div className="grid grid-cols-6 gap-3">
            {EMOJIS.map((e) => (
              <button
                key={e}
                onClick={() => setEmoji(e)}
                className={`aspect-square rounded-2xl text-3xl flex items-center justify-center transition-all ${
                  emoji === e ? 'bg-teal-100 ring-2 ring-teal-400 scale-105' : 'bg-slate-50 hover:bg-slate-100'
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      ),
    },
    {
      title: 'Daily mood reminders?',
      desc: 'Would you like a gentle nudge to check in each day?',
      content: (
        <div className="py-6 space-y-4">
          <button
            onClick={() => setReminder(!reminder)}
            className={`w-full p-5 rounded-2xl border-2 transition-all text-left ${
              reminder ? 'border-teal-400 bg-teal-50' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-700">Enable reminders</p>
                <p className="text-xs text-slate-400 mt-0.5">A friendly daily check-in</p>
              </div>
              <div className={`w-12 h-7 rounded-full transition-colors ${reminder ? 'bg-teal-500' : 'bg-slate-200'} relative`}>
                <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-all ${reminder ? 'left-5.5' : 'left-0.5'}`} />
              </div>
            </div>
          </button>
          {reminder && (
            <div className="px-5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Reminder time</label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full mt-1.5 px-4 py-3 rounded-2xl border border-slate-200 text-slate-700 outline-none focus:border-teal-400"
              />
            </div>
          )}
        </div>
      ),
    },
  ];

  const isLast = step === steps.length - 1;
  const canProceed = step === 1 ? name.trim().length > 0 : true;

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-emerald-50 to-cyan-50 flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="flex gap-1.5 mb-8">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i <= step ? 'bg-teal-500' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>

          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-6 border border-slate-100">
            <h2 className="text-xl font-bold text-slate-800">{steps[step].title}</h2>
            <p className="text-sm text-slate-400 mt-1">{steps[step].desc}</p>
            {steps[step].content}

            <button
              onClick={() => (isLast ? finish() : setStep(step + 1))}
              disabled={!canProceed || saving}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-semibold text-sm shadow-lg shadow-teal-200 hover:shadow-xl transition-all disabled:opacity-40 flex items-center justify-center gap-2"
            >
              {saving ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isLast ? (
                <>
                  <Check className="w-4 h-4" /> Get Started
                </>
              ) : (
                <>
                  Continue <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {step === 0 && (
              <button
                onClick={() => signOut()}
                className="w-full mt-3 py-2.5 text-sm text-slate-400 hover:text-slate-600"
              >
                Sign out instead
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
