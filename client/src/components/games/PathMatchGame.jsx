import { useState, useEffect } from 'react';
import { logGameResult } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';
const GRID = 4;
function generatePath(length) {
    const start = Math.floor(Math.random() * (GRID * GRID));
    const path = [start];
    while (path.length < length) {
        const last = path[path.length - 1];
        const r = Math.floor(last / GRID);
        const c = last % GRID;
        const neighbors = [
            r > 0 ? (r - 1) * GRID + c : -1,
            r < GRID - 1 ? (r + 1) * GRID + c : -1,
            c > 0 ? r * GRID + (c - 1) : -1,
            c < GRID - 1 ? r * GRID + (c + 1) : -1,
        ].filter((n) => n !== -1 && !path.includes(n));
        if (neighbors.length === 0)
            break;
        path.push(neighbors[Math.floor(Math.random() * neighbors.length)]);
    }
    return path;
}
export default function PathMatchGame({ onBack }) {
    const { t, speakText } = useLanguage();
    const gt = t.games['path-match'];
    const [level, setLevel] = useState(1);
    const [path, setPath] = useState(() => generatePath(4));
    const [activeStep, setActiveStep] = useState(0);
    const [phase, setPhase] = useState('show');
    const [speechDone, setSpeechDone] = useState(false);
    const [userPath, setUserPath] = useState([]);
    useEffect(() => {
        if (phase === 'show' && activeStep === 0) {
            setSpeechDone(false);
            let cancelled = false;
            speakText(gt.startSpeech, () => {
                if (!cancelled)
                    setSpeechDone(true);
            });
            return () => {
                cancelled = true;
            };
        }
        if (phase === 'input')
            speakText(gt.inputSpeech);
        if (phase === 'won') {
            speakText(gt.winSpeech);
            logGameResult({ gameType: 'path-match', difficulty: level, accuracy: 100 });
        }
        if (phase === 'lost') {
            speakText(gt.loseSpeech);
            logGameResult({ gameType: 'path-match', difficulty: level, accuracy: 0, completed: false });
        }
    }, [phase, activeStep, speakText, gt]);
    useEffect(() => {
        if (phase !== 'show' || !speechDone)
            return;
        if (activeStep >= path.length) {
            const doneTimer = setTimeout(() => setPhase('input'), 400);
            return () => clearTimeout(doneTimer);
        }
        const timer = setTimeout(() => setActiveStep((s) => s + 1), 550);
        return () => clearTimeout(timer);
    }, [phase, speechDone, activeStep, path]);
    const startRound = (nextLevel) => {
        setLevel(nextLevel);
        setPath(generatePath(Math.min(10, nextLevel + 3)));
        setActiveStep(0);
        setUserPath([]);
        setPhase('show');
    };
    const handleTap = (idx) => {
        if (phase !== 'input')
            return;
        const next = [...userPath, idx];
        setUserPath(next);
        const step = next.length - 1;
        if (next[step] !== path[step]) {
            setPhase('lost');
            return;
        }
        if (next.length === path.length) {
            setPhase('won');
        }
    };
    return (<div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-medium text-ink">{gt.title}</h2>
          <p className="text-sm text-ink-muted">{gt.description}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-control bg-surface-muted px-3 py-1.5 text-sm font-bold">{t.level}: {level}</span>
          <button type="button" onClick={onBack} className="rounded-control bg-primary px-4 py-1.5 text-sm font-bold text-ink-inverse hover:bg-primary-dark">
            {t.back}
          </button>
        </div>
      </div>

      {phase === 'won' && (<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4">
          <p className="text-base font-bold text-primary-dark">Perfect! You matched the path.</p>
          <button type="button" onClick={() => startRound(level + 1)} className="rounded-control bg-primary px-4 py-1.5 text-sm font-bold text-ink-inverse hover:bg-primary-dark">
            Next Level
          </button>
        </div>)}

      {phase === 'lost' && (<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4">
          <p className="text-base font-bold text-rose-700">Wrong step! Try again.</p>
          <button type="button" onClick={() => startRound(level)} className="rounded-control border border-line200 bg-white px-4 py-1.5 text-sm font-bold hover:bg-surface-muted">
            Retry Level {level}
          </button>
        </div>)}

      <div className="mx-auto grid max-w-sm grid-cols-4 gap-3">
        {Array.from({ length: GRID * GRID }).map((_, idx) => {
            const shownIndex = path.indexOf(idx);
            const isLitInShow = phase === 'show' && shownIndex !== -1 && shownIndex <= activeStep;
            const isPicked = userPath.includes(idx);
            return (<button key={idx} type="button" onClick={() => handleTap(idx)} className={`flex aspect-square items-center justify-center rounded-xl border text-lg font-bold transition ${isLitInShow || isPicked
                    ? 'border-primary bg-primary text-ink-inverse shadow-sm'
                    : 'border-line200 bg-surface-muted text-ink-muted hover:bg-line200/50'}`}>
              {isLitInShow ? shownIndex + 1 : isPicked ? userPath.indexOf(idx) + 1 : ''}
            </button>);
        })}
      </div>
    </div>);
}
