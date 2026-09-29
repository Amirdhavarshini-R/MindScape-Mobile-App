import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { BREATHING_TECHNIQUES } from '@/lib/types';
import { showToast } from '@/lib/toast';
import { ArrowLeft, Play, Square, Wind } from 'lucide-react';

interface Props {
  onBack: () => void;
}

type Phase = 'idle' | 'inhale' | 'hold1' | 'exhale' | 'hold2' | 'done';

export default function Breathing({ onBack }: Props) {
  const { user } = useAuth();
  const [technique, setTechnique] = useState(BREATHING_TECHNIQUES[0]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [count, setCount] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef = useRef<Phase>('idle');
  const countRef = useRef(0);
  const cyclesRef = useRef(0);
  const secondsRef = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    countRef.current = count;
  }, [count]);

  function startSession() {
    setPhase('inhale');
    setCount(technique.inhale);
    setCycles(0);
    setTotalSeconds(0);
    secondsRef.current = 0;

    intervalRef.current = setInterval(() => {
      secondsRef.current++;
      setTotalSeconds(secondsRef.current);

      setCount((prev) => {
        const next = prev - 1;
        if (next > 0) return next;

        const currentPhase = phaseRef.current;
        let nextPhase: Phase = 'inhale';

        if (currentPhase === 'inhale') nextPhase = technique.hold1 > 0 ? 'hold1' : 'exhale';
        else if (currentPhase === 'hold1') nextPhase = 'exhale';
        else if (currentPhase === 'exhale') nextPhase = technique.hold2 > 0 ? 'hold2' : 'inhale';
        else if (currentPhase === 'hold2') nextPhase = 'inhale';

        if (nextPhase === 'inhale' && currentPhase !== 'inhale') {
          cyclesRef.current++;
          setCycles(cyclesRef.current);
          if (cyclesRef.current >= 8) {
            stopSession(true);
            return 0;
          }
        }

        setPhase(nextPhase);
        const durations: Record<string, number> = {
          inhale: technique.inhale,
          hold1: technique.hold1,
          exhale: technique.exhale,
          hold2: technique.hold2,
        };
        return durations[nextPhase] || 1;
      });
    }, 1000);
  }

  async function stopSession(completed = false) {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (completed) {
      setPhase('done');
      if (user && totalSeconds > 0) {
        await supabase.from('breathing_sessions').insert({
          user_id: user.id,
          technique: technique.id,
          duration_seconds: totalSeconds,
        });
      }
      showToast('Great job! Session saved.', 'success');
      setTimeout(() => {
        setPhase('idle');
        setCycles(0);
      }, 2500);
    } else {
      setPhase('idle');
      setCycles(0);
    }
  }

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const phaseLabels: Record<string, string> = {
    inhale: 'Breathe In',
    hold1: 'Hold',
    exhale: 'Breathe Out',
    hold2: 'Hold',
  };

  const circleScale = phase === 'inhale' ? 'scale-130' : phase === 'exhale' ? 'scale-70' : phase === 'hold1' || phase === 'hold2' ? 'scale-100' : 'scale-100';
  const isActive = phase !== 'idle' && phase !== 'done';

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center gap-3">
          <button onClick={() => { stopSession(false); onBack(); }} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-slate-800">Breathing Exercises</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-6">
        {phase === 'idle' && (
          <div className="animate-fadeIn">
            <h2 className="text-lg font-bold text-slate-800 mb-1">Choose a Technique</h2>
            <p className="text-sm text-slate-400 mb-6">Find the breathing pattern that works for you.</p>
            <div className="space-y-3">
              {BREATHING_TECHNIQUES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTechnique(t)}
                  className={`w-full p-4 rounded-2xl border-2 transition-all text-left ${
                    technique.id === t.id ? 'border-sky-400 bg-sky-50' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${t.color} flex items-center justify-center text-white`}>
                      <Wind className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-slate-800 text-sm">{t.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{t.desc}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={startSession}
              className="w-full mt-6 py-4 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-500 text-white font-semibold text-sm shadow-lg shadow-sky-200 hover:shadow-xl flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" /> Start Session
            </button>
          </div>
        )}

        {(isActive || phase === 'done') && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fadeIn">
            <div className="relative flex items-center justify-center mb-8">
              <div className={`w-48 h-48 rounded-full bg-gradient-to-br ${technique.color} opacity-20 transition-transform duration-1000 ease-in-out ${circleScale}`} />
              <div className={`absolute w-36 h-36 rounded-full bg-gradient-to-br ${technique.color} opacity-40 transition-transform duration-1000 ease-in-out ${circleScale}`} />
              <div className={`absolute w-24 h-24 rounded-full bg-gradient-to-br ${technique.color} flex items-center justify-center transition-transform duration-1000 ease-in-out ${circleScale}`}>
                {phase === 'done' ? (
                  <span className="text-3xl">✓</span>
                ) : (
                  <span className="text-4xl font-bold text-white">{count}</span>
                )}
              </div>
            </div>
            {phase === 'done' ? (
              <p className="text-xl font-bold text-slate-700">Session Complete!</p>
            ) : (
              <>
                <p className="text-2xl font-bold text-slate-700 mb-2">{phaseLabels[phase]}</p>
                <p className="text-sm text-slate-400">Cycle {cycles} of 8</p>
              </>
            )}
            {isActive && (
              <button
                onClick={() => stopSession(false)}
                className="mt-8 px-6 py-3 rounded-2xl bg-white border border-slate-200 text-slate-500 font-semibold text-sm hover:bg-slate-50 flex items-center gap-2"
              >
                <Square className="w-4 h-4" /> Stop
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
