import { useEffect, useState } from 'react';

export default function Splash() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 500);
    const t2 = setTimeout(() => setPhase(2), 1200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-teal-500 via-emerald-500 to-cyan-600 text-white overflow-hidden relative">
      <div className="absolute inset-0 opacity-20">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white/30"
            style={{
              width: `${80 + i * 60}px`,
              height: `${80 + i * 60}px`,
              top: `${15 + i * 12}%`,
              left: `${10 + i * 14}%`,
              animation: `float ${3 + i * 0.5}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>

      <div
        className="relative z-10 flex flex-col items-center transition-all duration-700"
        style={{ transform: phase >= 1 ? 'scale(1)' : 'scale(0.5)', opacity: phase >= 1 ? 1 : 0 }}
      >
        <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-6 shadow-2xl">
          <span className="text-5xl">🌿</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Mindscape</h1>
        <p
          className="text-white/80 mt-2 text-sm transition-opacity duration-500"
          style={{ opacity: phase >= 2 ? 1 : 0 }}
        >
          Your mental wellness companion
        </p>
      </div>

      <div className="absolute bottom-12 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-white/60"
            style={{ animation: `float 1s ease-in-out ${i * 0.15}s infinite` }}
          />
        ))}
      </div>
    </div>
  );
}
