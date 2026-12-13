import { useState, useEffect } from 'react';
import { logGameResult } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';
const GRID_SIZE = 16;
function pickBlocks(count) {
    const indices = Array.from({ length: GRID_SIZE }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices.slice(0, count);
}
export default function MemoryBlocksGame({ onBack }) {
    const { t, speakText } = useLanguage();
    const gt = t.games['memory-blocks'];
    const [level, setLevel] = useState(1);
    const [targets, setTargets] = useState(() => pickBlocks(3));
    const [selected, setSelected] = useState([]);
    const [phase, setPhase] = useState('show');
    useEffect(() => {
        if (phase === 'show') {
            let timer;
            let cancelled = false;
            speakText(gt.startSpeech, () => {
                if (cancelled)
                    return;
                timer = setTimeout(() => setPhase('guess'), 1800);
            });
            return () => {
                cancelled = true;
                if (timer)
                    clearTimeout(timer);
            };
        }
        if (phase === 'guess')
            speakText(gt.guessSpeech);
        if (phase === 'won') {
            speakText(gt.winSpeech);
            logGameResult({ gameType: 'memory-blocks', difficulty: level, accuracy: 100 });
        }
        if (phase === 'lost') {
            speakText(gt.loseSpeech);
            logGameResult({ gameType: 'memory-blocks', difficulty: level, accuracy: 0, completed: false });
        }
    }, [phase, targets, speakText, gt]);
    const startRound = (nextLevel) => {
        setLevel(nextLevel);
        setTargets(pickBlocks(Math.min(8, nextLevel + 2)));
        setSelected([]);
        setPhase('show');
    };
    const handleTap = (idx) => {
        if (phase !== 'guess' || selected.includes(idx))
            return;
        const next = [...selected, idx];
        setSelected(next);
        if (!targets.includes(idx)) {
            setPhase('lost');
            return;
        }
        if (next.length === targets.length) {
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
          <p className="text-base font-bold text-primary-dark">Nice! You found all {targets.length} blocks.</p>
          <button type="button" onClick={() => startRound(level + 1)} className="rounded-control bg-primary px-4 py-1.5 text-sm font-bold text-ink-inverse hover:bg-primary-dark">
            Next Level
          </button>
        </div>)}

      {phase === 'lost' && (<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4">
          <p className="text-base font-bold text-rose-700">Oops! That block wasn&apos;t highlighted.</p>
          <button type="button" onClick={() => startRound(level)} className="rounded-control border border-line200 bg-white px-4 py-1.5 text-sm font-bold hover:bg-surface-muted">
            Retry Level {level}
          </button>
        </div>)}

      <div className="mx-auto grid max-w-sm grid-cols-4 gap-3">
        {Array.from({ length: GRID_SIZE }).map((_, idx) => {
            const isTarget = targets.includes(idx);
            const isPicked = selected.includes(idx);
            const showHighlight = (phase === 'show' && isTarget) || (isPicked && isTarget) || (phase === 'lost' && isTarget);
            const isWrong = isPicked && !isTarget;
            return (<button key={idx} type="button" onClick={() => handleTap(idx)} className={`aspect-square rounded-xl border transition ${isWrong
                    ? 'border-rose-400 bg-rose-400'
                    : showHighlight
                        ? 'border-primary bg-primary shadow-sm'
                        : 'border-line200 bg-surface-muted hover:bg-line200/50'}`}/>);
        })}
      </div>
    </div>);
}
