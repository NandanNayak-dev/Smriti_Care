import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import { logGameResult } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';

const PAD_POSITIONS = [
  { id: 0, x: 18, y: 26 },
  { id: 1, x: 50, y: 20 },
  { id: 2, x: 80, y: 28 },
  { id: 3, x: 26, y: 54 },
  { id: 4, x: 52, y: 50 },
  { id: 5, x: 78, y: 56 },
  { id: 6, x: 32, y: 80 },
  { id: 7, x: 66, y: 80 },
];

function generateSequence(length) {
  const seq = [];
  while (seq.length < length) {
    const next = Math.floor(Math.random() * PAD_POSITIONS.length);
    if (seq[seq.length - 1] !== next) seq.push(next);
  }
  return seq;
}

function PondFrog() {
  return (
    <svg viewBox="0 0 48 48" className="h-10 w-10 drop-shadow">
      <ellipse cx="24" cy="27" rx="14" ry="11" fill="#f97316" stroke="#7c2d12" strokeWidth="2" />
      <circle cx="17" cy="16" r="5" fill="#fb923c" stroke="#7c2d12" strokeWidth="2" />
      <circle cx="31" cy="16" r="5" fill="#fb923c" stroke="#7c2d12" strokeWidth="2" />
      <circle cx="17" cy="16" r="2" fill="#0f172a" />
      <circle cx="31" cy="16" r="2" fill="#0f172a" />
      <path d="M18 30 Q24 34 30 30" stroke="#7c2d12" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function FrogLeapGame({ onBack }) {
  const { t, speakText } = useLanguage();
  const gt = t.games['frog-leap'];
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState('start'); // start | show | leap | won | lost
  const [sequence, setSequence] = useState(() => generateSequence(3));
  const [showStep, setShowStep] = useState(0);
  const [userSeq, setUserSeq] = useState([]);
  const [calmPace, setCalmPace] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (phase === 'show' && showStep === 0) speakText(gt.startSpeech);
    if (phase === 'won') {
      speakText(gt.winSpeech);
      logGameResult({ gameType: 'frog-leap', difficulty: level, accuracy: 100 });
    }
    if (phase === 'lost') {
      logGameResult({ gameType: 'frog-leap', difficulty: level, accuracy: 0, completed: false });
    }
  }, [phase, showStep, speakText, gt]);

  useEffect(() => {
    if (phase !== 'show') return;
    if (showStep >= sequence.length) {
      const doneTimer = setTimeout(() => setPhase('leap'), 400);
      return () => clearTimeout(doneTimer);
    }
    const timer = setTimeout(() => setShowStep((s) => s + 1), calmPace ? 800 : 550);
    return () => clearTimeout(timer);
  }, [phase, showStep, sequence, calmPace]);

  const startRound = (nextLevel) => {
    setLevel(nextLevel);
    setSequence(generateSequence(Math.min(7, nextLevel + 2)));
    setShowStep(0);
    setUserSeq([]);
    setPhase('show');
  };

  const handlePadTap = (padId) => {
    if (phase !== 'leap') return;
    const next = [...userSeq, padId];
    setUserSeq(next);
    const step = next.length - 1;
    if (next[step] !== sequence[step]) {
      setPhase('lost');
      return;
    }
    if (next.length === sequence.length) {
      setScore((s) => s + level * 10);
      setPhase('won');
    }
  };

  const activePad =
    phase === 'show' && showStep < sequence.length
      ? sequence[showStep]
      : phase === 'leap' && userSeq.length > 0
        ? userSeq[userSeq.length - 1]
        : 4;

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
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            title="Settings"
            className="rounded-full border border-line200 bg-white p-2 text-ink-muted hover:text-ink"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="flex items-center justify-between rounded-xl border border-line200 bg-surface-muted/60 px-4 py-3 text-sm">
          <span className="font-medium text-ink">Calm Pace (slower lily-pad highlights)</span>
          <button
            type="button"
            onClick={() => setCalmPace((c) => !c)}
            className={`rounded-control px-3 py-1 text-xs font-bold ${
              calmPace ? 'bg-primary text-ink-inverse' : 'border border-line200 bg-white text-ink'
            }`}
          >
            {calmPace ? 'On' : 'Off'}
          </button>
        </div>
      )}

      <div className="relative h-80 w-full overflow-hidden rounded-2xl border border-teal-600/40 bg-gradient-to-b from-cyan-400 via-teal-500 to-sky-700 shadow-inner">
        {/* Decorative reeds in lower-left */}
        <div className="pointer-events-none absolute bottom-0 left-3 flex items-end gap-1 opacity-80">
          <div className="h-16 w-1.5 rounded-t-full bg-emerald-800" />
          <div className="h-24 w-1.5 rounded-t-full bg-emerald-700" />
          <div className="h-14 w-1.5 rounded-t-full bg-emerald-900" />
        </div>

        {PAD_POSITIONS.map((pad) => {
          const isLit = phase === 'show' && showStep < sequence.length && sequence[showStep] === pad.id;
          const isFrogHere = activePad === pad.id;

          return (
            <button
              key={pad.id}
              type="button"
              onClick={() => handlePadTap(pad.id)}
              style={{ left: `${pad.x}%`, top: `${pad.y}%`, transform: 'translate(-50%, -50%)' }}
              className={`absolute flex h-16 w-16 items-center justify-center rounded-full border-2 transition ${
                isLit
                  ? 'scale-110 border-yellow-300 bg-emerald-400 ring-4 ring-yellow-200/70'
                  : 'border-emerald-700 bg-emerald-500/90 hover:bg-emerald-400'
              }`}
            >
              {isFrogHere && <PondFrog />}
            </button>
          );
        })}
      </div>

      {phase === 'start' && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => startRound(1)}
            className="min-h-12 rounded-control bg-terra600 px-10 py-2.5 text-base font-bold text-paper50 shadow-sm hover:bg-terra700"
          >
            Start
          </button>
        </div>
      )}

      {phase === 'won' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4">
          <p className="text-base font-bold text-primary-dark">Well done! The frog leaped across safely.</p>
          <button
            type="button"
            onClick={() => startRound(level + 1)}
            className="rounded-control bg-primary px-5 py-2 text-sm font-bold text-ink-inverse hover:bg-primary-dark"
          >
            {t.nextLevel}
          </button>
        </div>
      )}

      {phase === 'lost' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4">
          <p className="text-base font-bold text-rose-700">Oops! Wrong lily pad. Try again.</p>
          <button
            type="button"
            onClick={() => startRound(level)}
            className="rounded-control border border-line200 bg-white px-5 py-2 text-sm font-bold hover:bg-surface-muted"
          >
            {t.retry}
          </button>
        </div>
      )}

      <p className="text-center text-xs text-ink-muted">
        SmritiCare supports cognitive care and does not diagnose or treat medical conditions.
      </p>
    </div>
  );
}
