import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { showToast } from '@/lib/toast';
import { ArrowLeft, Play, Pause, Volume2, VolumeX, Heart } from 'lucide-react';

interface Props {
  onBack: () => void;
}

interface Track {
  id: string;
  name: string;
  desc: string;
  emoji: string;
  color: string;
  freq: number;
  freq2: number;
  duration: number;
}

const TRACKS: Track[] = [
  { id: 'ocean', name: 'Ocean Waves', desc: 'Deep relaxation', emoji: '🌊', color: 'from-sky-400 to-blue-500', freq: 136.1, freq2: 200, duration: 300 },
  { id: 'forest', name: 'Forest Rain', desc: 'Gentle & grounding', emoji: '🌧️', color: 'from-emerald-400 to-green-500', freq: 174, freq2: 285, duration: 300 },
  { id: 'zen', name: 'Zen Garden', desc: 'Meditation', emoji: '🧘', color: 'from-violet-400 to-purple-500', freq: 432, freq2: 528, duration: 300 },
  { id: 'sleep', name: 'Deep Sleep', desc: 'Drift off calmly', emoji: '🌙', color: 'from-indigo-400 to-blue-600', freq: 96, freq2: 128, duration: 600 },
  { id: 'focus', name: 'Focus Flow', desc: 'Clear your mind', emoji: '🎯', color: 'from-amber-400 to-orange-500', freq: 741, freq2: 852, duration: 300 },
  { id: 'calm', name: 'Calming Breeze', desc: 'Reduce anxiety', emoji: '🍃', color: 'from-teal-400 to-cyan-500', freq: 396, freq2: 417, duration: 300 },
];

export default function Music({ onBack }: Props) {
  const { user } = useAuth();
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorsRef = useRef<{ osc1: OscillatorNode; osc2: OscillatorNode; gain: GainNode; lfo: OscillatorNode; lfoGain: GainNode; noiseSource: AudioBufferSourceNode; noiseGain: GainNode } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [volume, setVolume] = useState(0.5);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('game_scores')
      .select('*')
      .eq('user_id', user.id)
      .eq('game_name', 'music_favorite')
      .then(({ data }) => {
        if (data) setFavorites((data as any[]).map((d) => d.score.toString()));
      });
  }, [user]);

  // Initialize AudioContext on first user interaction
  function getAudioContext(): AudioContext {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }

  function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    return buffer;
  }

  function playTrack(track: Track) {
    stopTrack();
    const ctx = getAudioContext();

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(muted ? 0 : volume * 0.3, ctx.currentTime + 0.5);
    gain.connect(ctx.destination);

    // Main tone
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = track.freq;
    osc1.connect(gain);
    osc1.start();

    // Secondary tone for harmony / binaural effect
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = track.freq2;
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.5;
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    osc2.start();

    // LFO for gentle amplitude modulation (wave-like effect)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.15;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = volume * 0.15;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();

    // Noise layer for ambient texture (rain/ocean feel)
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createNoiseBuffer(ctx);
    noiseSource.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 800;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = muted ? 0 : volume * 0.08;
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSource.start();

    oscillatorsRef.current = { osc1, osc2, gain, lfo, lfoGain, noiseSource, noiseGain };
    setCurrentTrack(track);
    setPlaying(true);
    setElapsed(0);

    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        if (e >= track.duration) {
          stopTrack();
          return 0;
        }
        return e + 1;
      });
    }, 1000);
  }

  function stopTrack() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (oscillatorsRef.current) {
      const ctx = audioCtxRef.current;
      const { osc1, osc2, gain, lfo, noiseSource } = oscillatorsRef.current;
      if (ctx) {
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
      }
      setTimeout(() => {
        try { osc1.stop(); } catch {}
        try { osc2.stop(); } catch {}
        try { lfo.stop(); } catch {}
        try { noiseSource.stop(); } catch {}
      }, 400);
      oscillatorsRef.current = null;
    }
    setPlaying(false);
    setCurrentTrack(null);
    setElapsed(0);
  }

  function togglePlay(track: Track) {
    if (playing && currentTrack?.id === track.id) {
      stopTrack();
    } else {
      playTrack(track);
    }
  }

  function toggleMute() {
    setMuted((m) => {
      const newMuted = !m;
      if (oscillatorsRef.current && audioCtxRef.current) {
        const { gain, noiseGain } = oscillatorsRef.current;
        gain.gain.linearRampToValueAtTime(newMuted ? 0 : volume * 0.3, audioCtxRef.current.currentTime + 0.2);
        noiseGain.gain.linearRampToValueAtTime(newMuted ? 0 : volume * 0.08, audioCtxRef.current.currentTime + 0.2);
      }
      return newMuted;
    });
  }

  function changeVolume(v: number) {
    setVolume(v);
    if (oscillatorsRef.current && audioCtxRef.current && !muted) {
      const { gain, noiseGain } = oscillatorsRef.current;
      gain.gain.linearRampToValueAtTime(v * 0.3, audioCtxRef.current.currentTime + 0.2);
      noiseGain.gain.linearRampToValueAtTime(v * 0.08, audioCtxRef.current.currentTime + 0.2);
    }
  }

  async function toggleFavorite(trackId: string) {
    const isFav = favorites.includes(trackId);
    if (isFav) {
      setFavorites((prev) => prev.filter((f) => f !== trackId));
      if (user) {
        await supabase.from('game_scores').delete().eq('user_id', user.id).eq('game_name', 'music_favorite').eq('score', parseInt(trackId));
      }
    } else {
      setFavorites((prev) => [...prev, trackId]);
      if (user) {
        await supabase.from('game_scores').insert({ user_id: user.id, game_name: 'music_favorite', score: parseInt(trackId) });
      }
    }
  }

  useEffect(() => () => { stopTrack(); if (audioCtxRef.current) audioCtxRef.current.close(); }, []);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 to-indigo-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => { stopTrack(); onBack(); }} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-slate-800">Music</h1>
          </div>
          <button onClick={toggleMute} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-6">
        {currentTrack && (
          <div className={`bg-gradient-to-br ${currentTrack.color} rounded-3xl p-6 text-white shadow-lg mb-6 animate-scaleIn`}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl backdrop-blur-sm">
                {currentTrack.emoji}
              </div>
              <div className="flex-1">
                <h2 className="font-bold text-lg">{currentTrack.name}</h2>
                <p className="text-sm text-white/80">{currentTrack.desc}</p>
                <p className="text-xs text-white/60 mt-1">{formatTime(elapsed)} / {formatTime(currentTrack.duration)}</p>
              </div>
              <button onClick={() => stopTrack()} className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors">
                <Pause className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 h-1.5 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-white/60 rounded-full transition-all" style={{ width: `${(elapsed / currentTrack.duration) * 100}%` }} />
            </div>
          </div>
        )}

        <div className="mb-6">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-2">
            <Volume2 className="w-3 h-3" /> Volume
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => changeVolume(parseFloat(e.target.value))}
            className="w-full mt-2 accent-violet-500"
          />
        </div>

        <h2 className="font-bold text-slate-800 text-sm mb-3">Relaxation Tracks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {TRACKS.map((track) => (
            <div
              key={track.id}
              className={`bg-white rounded-3xl p-4 shadow-sm border transition-all ${
                currentTrack?.id === track.id ? 'border-violet-300 ring-2 ring-violet-100' : 'border-slate-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <button
                  onClick={() => togglePlay(track)}
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${track.color} flex items-center justify-center text-2xl shadow-sm hover:scale-105 transition-transform shrink-0`}
                >
                  {playing && currentTrack?.id === track.id ? <Pause className="w-6 h-6 text-white" /> : <Play className="w-6 h-6 text-white ml-0.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-800 text-sm truncate">{track.name}</p>
                    <button onClick={() => toggleFavorite(track.id)} className="shrink-0">
                      <Heart className={`w-4 h-4 ${favorites.includes(track.id) ? 'fill-rose-400 text-rose-400' : 'text-slate-300'}`} />
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">{track.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 bg-violet-50 rounded-3xl p-5 border border-violet-100">
          <p className="text-xs text-violet-600 font-semibold mb-1">How it works</p>
          <p className="text-xs text-slate-500">
            Each track uses healing frequencies and ambient tones generated in real-time. Put on headphones, close your eyes, and let the sounds wash over you.
          </p>
        </div>
      </div>
    </div>
  );
}
