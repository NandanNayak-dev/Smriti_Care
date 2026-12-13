import { useState, useEffect, useRef } from 'react';
import { logGameResult } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';

const FISH_COUNT = 5;

function createFish(targetCount) {
  return Array.from({ length: FISH_COUNT }, (_, id) => ({
    id,
    x: 15 + Math.random() * 70,
    y: 15 + Math.random() * 70,
    vx: (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.35),
    vy: (Math.random() > 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.3),
    isTarget: id < targetCount,
  }));
}

function StripedFish({ facingLeft, highlighted, selected }) {
  return (
    <svg
      viewBox="0 0 64 40"
      className={`h-11 w-14 drop-shadow transition-transform ${facingLeft ? '-scale-x-100' : ''} ${
        highlighted ? 'scale-110' : ''
      }`}
    >
      {/* Tail */}
      <path d="M12 20 L2 10 L4 20 L2 30 Z" fill="#f97316" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
      {/* Body */}
      <ellipse cx="34" cy="20" rx="22" ry="13" fill="#fb923c" stroke="#1e293b" strokeWidth="2.5" />
      {/* Yellow/white vertical stripes */}
      <path d="M24 8.5 Q27 20 24 31.5" stroke="#fde047" strokeWidth="4.5" fill="none" />
      <path d="M36 7.5 Q39 20 36 32.5" stroke="#fde047" strokeWidth="4.5" fill="none" />
      {/* Top fin */}
      <path d="M26 7.5 Q34 1 40 8" fill="#f97316" stroke="#1e293b" strokeWidth="2" />
      {/* Eye */}
      <circle cx="47" cy="17" r="3.5" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
      <circle cx="48" cy="17" r="1.5" fill="#0f172a" />
      {/* Selection / Target ring */}
      {(highlighted || selected) && (
        <ellipse
          cx="34"
          cy="20"
          rx="27"
          ry="17"
          fill="none"
          stroke={highlighted ? '#fde047' : '#38bdf8'}
          strokeWidth="2.5"
          strokeDasharray="4 3"
        />
      )}
    </svg>
  );
}

export default function FishTraceGame({ onBack }) {
  const { t, speakText } = useLanguage();
  const gt = t.games['fish-trace'];
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState('highlight'); // highlight | swim | select | won | lost
  const [fish, setFish] = useState(() => createFish(1));
  const [selectedIds, setSelectedIds] = useState([]);
  const [speechDone, setSpeechDone] = useState(false);
  const rafRef = useRef(null);

  const targetCount = Math.min(3, Math.ceil(level / 2));

  useEffect(() => {
    if (phase === 'highlight') {
      setSpeechDone(false);
      let cancelled = false;
      speakText(gt.startSpeech, () => {
        if (!cancelled) setSpeechDone(true);
      });
      return () => {
        cancelled = true;
      };
    }
    if (phase === 'select') speakText(gt.traceSpeech);
    if (phase === 'won') {
      speakText(gt.winSpeech);
      logGameResult({ gameType: 'fish-trace', difficulty: level, accuracy: 100 });
    }
    if (phase === 'lost') {
      speakText(gt.loseSpeech);
      logGameResult({ gameType: 'fish-trace', difficulty: level, accuracy: 0, completed: false });
    }
  }, [phase, speakText, gt]);

  // Highlight -> Swim
  useEffect(() => {
    if (phase !== 'highlight' || !speechDone) return;
    const timer = setTimeout(() => setPhase('swim'), 1800);
    return () => clearTimeout(timer);
  }, [phase, speechDone]);

  // Swim animation -> Select
  useEffect(() => {
    if (phase !== 'swim') return;
    const swimDuration = Math.min(6000, 3200 + level * 400);
    const stopTimer = setTimeout(() => setPhase('select'), swimDuration);

    const step = () => {
      setFish((prev) =>
        prev.map((f) => {
          let nx = f.x + f.vx;
          let ny = f.y + f.vy;
          let nvx = f.vx;
          let nvy = f.vy;
          if (nx < 10 || nx > 88) {
            nvx = -nvx;
            nx = Math.max(10, Math.min(88, nx));
          }
          if (ny < 12 || ny > 86) {
            nvy = -nvy;
            ny = Math.max(12, Math.min(86, ny));
          }
          return { ...f, x: nx, y: ny, vx: nvx, vy: nvy };
        }),
      );
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);

    return () => {
      clearTimeout(stopTimer);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, level]);

  const startRound = (nextLevel) => {
    const nextTargets = Math.min(3, Math.ceil(nextLevel / 2));
    setLevel(nextLevel);
    setFish(createFish(nextTargets));
    setSelectedIds([]);
    setPhase('highlight');
  };

  const toggleFish = (id) => {
    if (phase !== 'select') return;
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDoneSelecting = () => {
    if (phase !== 'select') return;
    const targetIds = fish.filter((f) => f.isTarget).map((f) => f.id);
    const correct =
      selectedIds.length === targetIds.length && targetIds.every((id) => selectedIds.includes(id));
    if (correct) {
      setScore((s) => s + level * 10);
      setPhase('won');
    } else {
      setPhase('lost');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-bold text-primary-dark hover:underline"
          >
            &lt; {t.back}
          </button>
          <h2 className="text-2xl font-medium text-ink">{gt.title}</h2>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary-dark">
            {t.level} {level}
          </span>
          <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-ink">
            Score {score}
          </span>
        </div>
      </div>

      <p className="text-center text-base font-medium text-ink">
        {phase === 'highlight' && `Watch the highlighted ${targetCount === 1 ? 'fish' : `${targetCount} fish`}!`}
        {phase === 'swim' && 'Follow the fish as they swim…'}
        {phase === 'select' && 'Tap the fish you were following'}
        {phase === 'won' && 'Great job! You tracked the right fish.'}
        {phase === 'lost' && 'Not quite — try tracking again.'}
      </p>

      <div className="relative h-80 w-full overflow-hidden rounded-2xl border border-slate-700 bg-gradient-to-b from-cyan-700 via-sky-800 to-slate-900 shadow-inner">
        {fish.map((f) => {
          const isHighlighted = phase === 'highlight' && f.isTarget;
          const isSelected = selectedIds.includes(f.id);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => toggleFish(f.id)}
              style={{ left: `${f.x}%`, top: `${f.y}%`, transform: 'translate(-50%, -50%)' }}
              className={`absolute rounded-full p-1 transition-shadow ${
                phase === 'select' ? 'cursor-pointer hover:scale-105' : 'cursor-default'
              }`}
            >
              <StripedFish facingLeft={f.vx < 0} highlighted={isHighlighted} selected={isSelected} />
            </button>
          );
        })}
      </div>

      {phase === 'select' && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleDoneSelecting}
            className="min-h-12 rounded-control bg-terra600 px-8 py-2.5 text-base font-bold text-paper50 shadow-sm hover:bg-terra700 disabled:opacity-50"
          >
            Done selecting
          </button>
        </div>
      )}

      {phase === 'won' && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => startRound(level + 1)}
            className="min-h-12 rounded-control bg-primary px-8 py-2.5 text-base font-bold text-ink-inverse hover:bg-primary-dark"
          >
            {t.nextLevel}
          </button>
        </div>
      )}

      {phase === 'lost' && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => startRound(level)}
            className="min-h-12 rounded-control border border-line200 bg-white px-8 py-2.5 text-base font-bold text-ink hover:bg-surface-muted"
          >
            {t.retry}
          </button>
        </div>
      )}
    </div>
  );
}
