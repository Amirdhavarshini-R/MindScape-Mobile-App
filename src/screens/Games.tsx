import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { showToast } from '@/lib/toast';
import { ArrowLeft, Gamepad2, Trophy, RotateCcw, X, Brain, Target, Sparkles, Check } from 'lucide-react';

interface Props {
  onBack: () => void;
}

type GameId = 'memory' | 'reaction' | 'bubbles' | 'colorMatch' | 'breathCount' | 'gratitude';

const GAMES: { id: GameId; name: string; desc: string; icon: React.ReactNode; color: string }[] = [
  { id: 'memory', name: 'Memory Match', desc: 'Find matching pairs', icon: <Brain className="w-6 h-6" />, color: 'from-violet-400 to-purple-500' },
  { id: 'reaction', name: 'Quick Tap', desc: 'Test your reflexes', icon: <Target className="w-6 h-6" />, color: 'from-rose-400 to-pink-500' },
  { id: 'bubbles', name: 'Bubble Pop', desc: 'Pop as many as you can', icon: <Sparkles className="w-6 h-6" />, color: 'from-sky-400 to-cyan-500' },
  { id: 'colorMatch', name: 'Color Match', desc: 'Match the word to the color', icon: <Gamepad2 className="w-6 h-6" />, color: 'from-amber-400 to-orange-500' },
  { id: 'breathCount', name: 'Breath Count', desc: 'Count your breaths mindfully', icon: <Target className="w-6 h-6" />, color: 'from-teal-400 to-emerald-500' },
  { id: 'gratitude', name: 'Gratitude Garden', desc: 'Grow flowers with gratitude', icon: <Sparkles className="w-6 h-6" />, color: 'from-lime-400 to-green-500' },
];

const FEELING_OPTIONS = [
  { value: 1, label: 'Worse', emoji: '😞', color: 'border-rose-300 bg-rose-50 text-rose-600' },
  { value: 2, label: 'About the same', emoji: '😐', color: 'border-slate-300 bg-slate-50 text-slate-600' },
  { value: 3, label: 'A bit better', emoji: '🙂', color: 'border-lime-300 bg-lime-50 text-lime-600' },
  { value: 4, label: 'Much better', emoji: '😄', color: 'border-emerald-300 bg-emerald-50 text-emerald-600' },
];

const FEELING_LABELS: Record<number, string> = { 1: 'Worse', 2: 'About the same', 3: 'A bit better', 4: 'Much better' };

export default function Games({ onBack }: Props) {
  const { user } = useAuth();
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [highScores, setHighScores] = useState<Record<string, number>>({});
  const [postGamePrompt, setPostGamePrompt] = useState<{ gameName: string; sessionId: string } | null>(null);
  const [gameFeeling, setGameFeeling] = useState('');
  const [feelingScore, setFeelingScore] = useState<number | null>(null);
  const [savingFeeling, setSavingFeeling] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('game_scores')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) {
          const scores: Record<string, number> = {};
          (data as any[]).forEach((s) => {
            if (scores[s.game_name] === undefined || s.score > scores[s.game_name]) {
              scores[s.game_name] = s.score;
            }
          });
          setHighScores(scores);
        }
      });
  }, [user]);

  async function saveScore(game: string, score: number): Promise<string | null> {
    if (!user || score <= 0) return null;
    const sessionId = crypto.randomUUID();
    await supabase.from('game_scores').insert({
      user_id: user.id,
      game_name: game,
      score,
      game_session_id: sessionId,
    });
    setHighScores((prev) => ({ ...prev, [game]: Math.max(prev[game] ?? 0, score) }));
    return sessionId;
  }

  async function handleGameComplete(gameName: string, score: number) {
    const sessionId = await saveScore(gameName, score);
    if (sessionId) {
      setPostGamePrompt({ gameName, sessionId });
    }
  }

  async function saveFeeling() {
    if (!postGamePrompt || !user || feelingScore === null) return;
    setSavingFeeling(true);
    await supabase
      .from('game_scores')
      .update({ post_game_feeling: gameFeeling.trim() || FEELING_LABELS[feelingScore] })
      .eq('user_id', user.id)
      .eq('game_session_id', postGamePrompt.sessionId);
    setSavingFeeling(false);
    showToast('Thanks for sharing how you feel!', 'success');
    setPostGamePrompt(null);
    setGameFeeling('');
    setFeelingScore(null);
  }

  function dismissFeelingPrompt() {
    setPostGamePrompt(null);
    setGameFeeling('');
    setFeelingScore(null);
  }

  if (activeGame) {
    const game = GAMES.find((g) => g.id === activeGame)!;
    return (
      <GameWrapper title={game.name} onBack={() => setActiveGame(null)} color={game.color}>
        {activeGame === 'memory' && <MemoryGame onScore={(s) => handleGameComplete('memory', s)} />}
        {activeGame === 'reaction' && <ReactionGame onScore={(s) => handleGameComplete('reaction', s)} />}
        {activeGame === 'bubbles' && <BubbleGame onScore={(s) => handleGameComplete('bubbles', s)} />}
        {activeGame === 'colorMatch' && <ColorMatchGame onScore={(s) => handleGameComplete('colorMatch', s)} />}
        {activeGame === 'breathCount' && <BreathCountGame onScore={(s) => handleGameComplete('breathCount', s)} />}
        {activeGame === 'gratitude' && <GratitudeGame onScore={(s) => handleGameComplete('gratitude', s)} />}
      </GameWrapper>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-slate-800">Mini Games</h1>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-5 py-6">
        <div className="bg-gradient-to-br from-pink-400 to-rose-500 rounded-3xl p-6 text-white shadow-lg shadow-pink-200/50 mb-6">
          <div className="flex items-center gap-3">
            <Gamepad2 className="w-8 h-8" />
            <div>
              <h2 className="font-bold text-lg">Play & Relax</h2>
              <p className="text-sm text-white/80">Take a mindful break with a game</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {GAMES.map((g) => (
            <button
              key={g.id}
              onClick={() => setActiveGame(g.id)}
              className="group bg-white rounded-3xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-all text-left flex items-center gap-4"
            >
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${g.color} flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform shrink-0`}>
                {g.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-800 text-sm">{g.name}</p>
                <p className="text-xs text-slate-400">{g.desc}</p>
                {highScores[g.id] !== undefined && (
                  <p className="text-xs text-amber-500 font-semibold mt-1 flex items-center gap-1">
                    <Trophy className="w-3 h-3" /> Best: {highScores[g.id]}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Post-game feeling prompt */}
      {postGamePrompt && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-6 animate-fadeIn" onClick={dismissFeelingPrompt}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-slate-800 text-sm">How do you feel?</h3>
              <button onClick={dismissFeelingPrompt} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">You just played {postGamePrompt.gameName}. Take a moment to check in with yourself.</p>
            <div className="space-y-2 mb-4">
              {FEELING_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFeelingScore(opt.value)}
                  className={`w-full p-3 rounded-2xl border-2 transition-all flex items-center gap-3 ${
                    feelingScore === opt.value ? opt.color : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <span className="text-2xl">{opt.emoji}</span>
                  <span className="text-sm font-semibold">{opt.label}</span>
                </button>
              ))}
            </div>
            {feelingScore !== null && (
              <textarea
                value={gameFeeling}
                onChange={(e) => setGameFeeling(e.target.value)}
                placeholder="Want to add a note about how you feel? (optional)"
                rows={2}
                maxLength={300}
                className="w-full p-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-rose-400 resize-none mb-3 animate-fadeIn"
              />
            )}
            <button
              onClick={saveFeeling}
              disabled={feelingScore === null || savingFeeling}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold text-sm hover:shadow-lg disabled:opacity-40 flex items-center justify-center gap-2"
            >
              {savingFeeling ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <><Check className="w-4 h-4" /> Save Feeling</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GameWrapper({ title, children, onBack, color }: { title: string; children: React.ReactNode; onBack: () => void; color: string }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100/50">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center`}>
              <Gamepad2 className="w-4 h-4 text-white" />
            </div>
            <h1 className="font-bold text-slate-800 text-sm">{title}</h1>
          </div>
        </div>
      </header>
      <div className="max-w-2xl mx-auto px-5 py-6">{children}</div>
    </div>
  );
}

// === MEMORY MATCH ===
function MemoryGame({ onScore }: { onScore: (s: number) => void }) {
  const emojis = ['🌸', '🌿', '🦋', '🌊', '☀️', '🌙'];
  const [cards, setCards] = useState<{ emoji: string; flipped: boolean; matched: boolean }[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  function init() {
    const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5).map((emoji) => ({ emoji, flipped: false, matched: false }));
    setCards(shuffled);
    setFlipped([]);
    setMoves(0);
    setWon(false);
  }

  useEffect(init, []);

  function flip(idx: number) {
    if (cards[idx].flipped || cards[idx].matched || flipped.length === 2) return;
    const newCards = [...cards];
    newCards[idx].flipped = true;
    setCards(newCards);
    const newFlipped = [...flipped, idx];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = newFlipped;
      if (cards[a].emoji === cards[b].emoji) {
        setTimeout(() => {
          setCards((prev) => {
            const next = [...prev];
            next[a].matched = true;
            next[b].matched = true;
            if (next.every((c) => c.matched)) {
              setWon(true);
              const score = Math.max(100 - moves * 5, 10);
              onScore(score);
              showToast(`Memory Match complete! Score: ${score}`, 'success');
            }
            return next;
          });
          setFlipped([]);
        }, 500);
      } else {
        setTimeout(() => {
          setCards((prev) => {
            const next = [...prev];
            next[a].flipped = false;
            next[b].flipped = false;
            return next;
          });
          setFlipped([]);
        }, 900);
      }
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">Moves: <span className="font-bold text-slate-700">{moves}</span></p>
        <button onClick={init} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-500 text-sm hover:bg-slate-50">
          <RotateCcw className="w-4 h-4" /> Reset
        </button>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {cards.map((card, i) => (
          <button
            key={i}
            onClick={() => flip(i)}
            className={`aspect-square rounded-2xl flex items-center justify-center text-3xl transition-all ${
              card.matched
                ? 'bg-emerald-100 opacity-50'
                : card.flipped
                ? 'bg-white shadow-md border border-violet-200'
                : 'bg-gradient-to-br from-violet-400 to-purple-500 shadow-md hover:scale-105'
            }`}
          >
            {card.flipped || card.matched ? card.emoji : ''}
          </button>
        ))}
      </div>
      {won && (
        <div className="mt-6 text-center bg-white rounded-3xl p-6 shadow-sm border border-slate-100 animate-scaleIn">
          <div className="text-4xl mb-2">🎉</div>
          <p className="font-bold text-slate-800">You won in {moves} moves!</p>
          <button onClick={init} className="mt-4 px-6 py-3 rounded-2xl bg-violet-500 text-white font-semibold text-sm hover:bg-violet-600">
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}

// === REACTION GAME ===
function ReactionGame({ onScore }: { onScore: (s: number) => void }) {
  const [state, setState] = useState<'idle' | 'waiting' | 'ready' | 'result' | 'tooEarly'>('idle');
  const [reactionTime, setReactionTime] = useState(0);
  const startTimeRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roundsRef = useRef<number[]>([]);

  function start() {
    setState('waiting');
    const delay = 1500 + Math.random() * 3000;
    timeoutRef.current = setTimeout(() => {
      setState('ready');
      startTimeRef.current = Date.now();
    }, delay);
  }

  function tap() {
    if (state === 'waiting') {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setState('tooEarly');
    } else if (state === 'ready') {
      const time = Date.now() - startTimeRef.current;
      setReactionTime(time);
      roundsRef.current.push(time);
      setState('result');
      if (roundsRef.current.length >= 3) {
        const avg = Math.round(roundsRef.current.reduce((a, b) => a + b, 0) / roundsRef.current.length);
        const score = Math.max(1000 - avg, 0);
        onScore(score);
        showToast(`Average: ${avg}ms — Score: ${score}`, 'success');
        roundsRef.current = [];
      }
    }
  }

  useEffect(() => () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); }, []);

  return (
    <div>
      <p className="text-sm text-slate-500 mb-4 text-center">Tap as fast as you can when the screen turns green! 3 rounds.</p>
      <button
        onClick={state === 'idle' || state === 'result' || state === 'tooEarly' ? start : tap}
        className={`w-full aspect-[4/3] rounded-3xl flex flex-col items-center justify-center transition-all ${
          state === 'ready'
            ? 'bg-emerald-400'
            : state === 'waiting'
            ? 'bg-rose-400'
            : state === 'tooEarly'
            ? 'bg-amber-400'
            : 'bg-slate-200 hover:bg-slate-300'
        }`}
      >
        {state === 'idle' && <p className="text-slate-600 font-semibold text-lg">Tap to Start</p>}
        {state === 'waiting' && <p className="text-white font-semibold text-lg">Wait for green...</p>}
        {state === 'ready' && <p className="text-white font-bold text-2xl">TAP NOW!</p>}
        {state === 'result' && (
          <>
            <p className="text-slate-700 font-bold text-2xl">{reactionTime}ms</p>
            <p className="text-slate-500 text-sm mt-1">Round {roundsRef.current.length}/3 — Tap for next</p>
          </>
        )}
        {state === 'tooEarly' && (
          <>
            <p className="text-white font-bold text-lg">Too early!</p>
            <p className="text-white/80 text-sm mt-1">Tap to try again</p>
          </>
        )}
      </button>
    </div>
  );
}

// === BUBBLE POP ===
function BubbleGame({ onScore }: { onScore: (s: number) => void }) {
  const [bubbles, setBubbles] = useState<{ id: number; x: number; y: number; size: number; color: string }[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [playing, setPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextId = useRef(0);

  const colors = ['bg-sky-400', 'bg-cyan-400', 'bg-teal-400', 'bg-blue-400', 'bg-indigo-400'];

  function start() {
    setScore(0);
    setTimeLeft(20);
    setPlaying(true);
    setBubbles([]);

    intervalRef.current = setInterval(() => {
      setBubbles((prev) => [...prev, {
        id: nextId.current++,
        x: Math.random() * 80 + 5,
        y: Math.random() * 70 + 5,
        size: 40 + Math.random() * 40,
        color: colors[Math.floor(Math.random() * colors.length)],
      }].slice(-12));
    }, 600);

    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          if (timerRef.current) clearInterval(timerRef.current);
          setPlaying(false);
          setBubbles([]);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  useEffect(() => {
    if (!playing && timeLeft === 0 && score > 0) {
      onScore(score);
      showToast(`Time's up! You popped ${score} bubbles!`, 'success');
    }
  }, [playing, timeLeft, score, onScore]);

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); if (timerRef.current) clearInterval(timerRef.current); }, []);

  function pop(id: number) {
    setBubbles((prev) => prev.filter((b) => b.id !== id));
    setScore((s) => s + 1);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">Score: <span className="font-bold text-slate-700">{score}</span></p>
        <p className="text-sm text-slate-500">Time: <span className="font-bold text-slate-700">{timeLeft}s</span></p>
      </div>
      <div className="relative w-full aspect-square bg-gradient-to-br from-sky-100 to-cyan-100 rounded-3xl overflow-hidden">
        {bubbles.map((b) => (
          <button
            key={b.id}
            onClick={() => pop(b.id)}
            className={`absolute rounded-full ${b.color} opacity-70 hover:opacity-100 transition-opacity animate-scaleIn`}
            style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.size}px`, height: `${b.size}px` }}
          />
        ))}
        {!playing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <button onClick={start} className="px-6 py-3 rounded-2xl bg-sky-500 text-white font-semibold text-sm hover:bg-sky-600 shadow-lg">
              {score > 0 ? 'Play Again' : 'Start Popping!'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// === COLOR MATCH (Stroop test) ===
function ColorMatchGame({ onScore }: { onScore: (s: number) => void }) {
  const colors = [
    { name: 'RED', class: 'text-rose-500', bg: 'bg-rose-500' },
    { name: 'BLUE', class: 'text-blue-500', bg: 'bg-blue-500' },
    { name: 'GREEN', class: 'text-emerald-500', bg: 'bg-emerald-500' },
    { name: 'YELLOW', class: 'text-amber-500', bg: 'bg-amber-500' },
  ];
  const [word, setWord] = useState(colors[0]);
  const [wordColor, setWordColor] = useState(colors[0]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [playing, setPlaying] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function nextRound() {
    setWord(colors[Math.floor(Math.random() * colors.length)]);
    setWordColor(colors[Math.floor(Math.random() * colors.length)]);
  }

  function start() {
    setScore(0);
    setTimeLeft(20);
    setPlaying(true);
    nextRound();
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setPlaying(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  useEffect(() => {
    if (!playing && timeLeft === 0 && score > 0) {
      onScore(score);
      showToast(`Game over! Score: ${score}`, 'success');
    }
  }, [playing, timeLeft, score, onScore]);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  function answer(c: typeof colors[0]) {
    if (!playing) return;
    if (c.name === wordColor.name) {
      setScore((s) => s + 1);
      setFeedback('correct');
    } else {
      setFeedback('wrong');
    }
    setTimeout(() => setFeedback(null), 300);
    nextRound();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">Score: <span className="font-bold text-slate-700">{score}</span></p>
        <p className="text-sm text-slate-500">Time: <span className="font-bold text-slate-700">{timeLeft}s</span></p>
      </div>
      <p className="text-xs text-slate-400 text-center mb-4">Tap the button matching the COLOR of the word (not the text)</p>
      {playing ? (
        <>
          <div className={`bg-white rounded-3xl py-16 flex items-center justify-center mb-4 border-2 transition-colors ${
            feedback === 'correct' ? 'border-emerald-300' : feedback === 'wrong' ? 'border-rose-300' : 'border-slate-100'
          }`}>
            <span className={`text-5xl font-bold ${wordColor.class}`}>{word.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {colors.map((c) => (
              <button
                key={c.name}
                onClick={() => answer(c)}
                className={`py-4 rounded-2xl ${c.bg} text-white font-bold text-sm hover:opacity-90 transition-opacity`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-16">
          <button onClick={start} className="px-6 py-3 rounded-2xl bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600 shadow-lg">
            {score > 0 ? 'Play Again' : 'Start Game'}
          </button>
        </div>
      )}
    </div>
  );
}

// === BREATH COUNT ===
function BreathCountGame({ onScore }: { onScore: (s: number) => void }) {
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'inhale' | 'exhale'>('idle');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function start() {
    setCount(0);
    setPhase('inhale');
    let is_inhale = true;
    intervalRef.current = setInterval(() => {
      is_inhale = !is_inhale;
      setPhase(is_inhale ? 'inhale' : 'exhale');
      if (!is_inhale) {
        setCount((c) => {
          const next = c + 1;
          if (next >= 10) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            setPhase('idle');
            onScore(100);
            showToast('10 mindful breaths complete! +100 points', 'success');
          }
          return next;
        });
      }
    }, 4000);
  }

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  return (
    <div className="flex flex-col items-center justify-center py-8">
      <p className="text-sm text-slate-500 mb-6 text-center">Count 10 mindful breaths. Tap start and follow the circle.</p>
      <div className="relative flex items-center justify-center mb-8">
        <div className={`w-40 h-40 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 transition-transform duration-[4000ms] ease-in-out ${
          phase === 'inhale' ? 'scale-130' : phase === 'exhale' ? 'scale-70' : 'scale-100'
        }`} />
        <div className="absolute text-white font-bold text-2xl">
          {phase === 'idle' ? '' : phase === 'inhale' ? 'In' : 'Out'}
        </div>
      </div>
      <p className="text-3xl font-bold text-slate-700 mb-4">{count} / 10</p>
      {phase === 'idle' && (
        <button onClick={start} className="px-6 py-3 rounded-2xl bg-teal-500 text-white font-semibold text-sm hover:bg-teal-600 shadow-lg">
          {count > 0 ? 'Try Again' : 'Begin Breathing'}
        </button>
      )}
    </div>
  );
}

// === GRATITUDE GARDEN ===
interface Flower {
  id: string;
  message: string;
  flower_type: string;
  position_x: number;
}

function GratitudeGame({ onScore }: { onScore: (s: number) => void }) {
  const { user } = useAuth();
  const [flowers, setFlowers] = useState<Flower[]>([]);
  const [input, setInput] = useState('');
  const [showInput, setShowInput] = useState(false);
  const [selectedFlower, setSelectedFlower] = useState<Flower | null>(null);
  const [loading, setLoading] = useState(true);
  const flowerTypes = ['🌸', '🌺', '🌻', '🌷', '🌹', '🌼'];

  useEffect(() => {
    if (!user) return;
    supabase
      .from('gratitude_flowers')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setFlowers(data as Flower[]);
        setLoading(false);
      });
  }, [user]);

  async function plant() {
    if (!input.trim() || !user) return;
    const type = flowerTypes[Math.floor(Math.random() * flowerTypes.length)];
    const posX = 10 + Math.random() * 80;
    const { data, error } = await supabase
      .from('gratitude_flowers')
      .insert({ user_id: user.id, message: input.trim(), flower_type: type, position_x: posX })
      .select()
      .maybeSingle();
    if (error) {
      showToast('Could not plant flower.', 'error');
      return;
    }
    if (data) {
      const newFlower = data as Flower;
      setFlowers((prev) => [...prev, newFlower]);
      onScore((flowers.length + 1) * 10);
      showToast(`Flower planted! You have ${flowers.length + 1} flowers.`, 'success');
    }
    setInput('');
    setShowInput(false);
  }

  async function removeFlower(id: string) {
    const { error } = await supabase.from('gratitude_flowers').delete().eq('id', id);
    if (error) {
      showToast('Could not remove flower.', 'error');
      return;
    }
    setFlowers((prev) => prev.filter((f) => f.id !== id));
    setSelectedFlower(null);
    showToast('Flower removed', 'info');
  }

  return (
    <div>
      <p className="text-sm text-slate-500 mb-4 text-center">Write something you're grateful for to grow a flower. Tap a flower to read its message. Your garden is saved automatically.</p>
      <div className="relative w-full aspect-[2/1] bg-gradient-to-b from-sky-100 to-green-100 rounded-3xl overflow-hidden">
        <div className="absolute bottom-0 w-full h-1/3 bg-gradient-to-b from-green-200/50 to-green-300/50" />
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-lime-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : flowers.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-slate-400 text-sm">Your garden is empty. Plant your first flower!</p>
          </div>
        ) : (
          flowers.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFlower(f)}
              className="absolute bottom-4 text-4xl animate-scaleIn hover:scale-125 transition-transform"
              style={{ left: `${f.position_x}%` }}
            >
              {f.flower_type}
            </button>
          ))
        )}
      </div>
      <div className="mt-4">
        {showInput ? (
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && plant()}
              placeholder="I'm grateful for..."
              autoFocus
              maxLength={200}
              className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-lime-400"
            />
            <button onClick={plant} disabled={!input.trim()} className="px-4 py-3 rounded-2xl bg-lime-500 text-white font-semibold text-sm hover:bg-lime-600 disabled:opacity-40">
              Plant
            </button>
          </div>
        ) : (
          <button onClick={() => setShowInput(true)} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-lime-500 to-green-500 text-white font-semibold text-sm shadow-lg">
            Plant a Flower
          </button>
        )}
      </div>
      {flowers.length > 0 && (
        <p className="text-center text-xs text-slate-400 mt-3">{flowers.length} flower{flowers.length !== 1 ? 's' : ''} in your garden</p>
      )}

      {selectedFlower && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-6 animate-fadeIn" onClick={() => setSelectedFlower(null)}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="text-center">
              <div className="text-5xl mb-3">{selectedFlower.flower_type}</div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Gratitude</p>
              <p className="text-sm text-slate-700 leading-relaxed">{selectedFlower.message}</p>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setSelectedFlower(null)} className="flex-1 py-3 rounded-2xl border border-slate-200 text-slate-500 font-semibold text-sm hover:bg-slate-50">
                  Close
                </button>
                <button onClick={() => removeFlower(selectedFlower.id)} className="flex-1 py-3 rounded-2xl bg-rose-500 text-white font-semibold text-sm hover:bg-rose-600">
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
