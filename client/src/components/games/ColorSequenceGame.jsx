import { useState, useEffect } from 'react';
import { logGameResult } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';
const COLORS = [
    { id: 'red', label: 'Red', bg: 'bg-rose-500' },
    { id: 'blue', label: 'Blue', bg: 'bg-sky-500' },
    { id: 'green', label: 'Green', bg: 'bg-emerald-500' },
    { id: 'amber', label: 'Yellow', bg: 'bg-amber-400' },
];
function generateSequence(length) {
    return Array.from({ length }, () => COLORS[Math.floor(Math.random() * COLORS.length)].id);
}
export default function ColorSequenceGame({ onBack }) {
    const { t, speakText } = useLanguage();
    const gt = t.games['color-sequence'];
    const [level, setLevel] = useState(1);
    const [sequence, setSequence] = useState(() => generateSequence(3));
    const [phase, setPhase] = useState('memorize');
    const [userInput, setUserInput] = useState([]);
    useEffect(() => {
        if (phase === 'memorize') {
            let timer;
            let cancelled = false;
            speakText(gt.startSpeech, () => {
                if (cancelled)
                    return;
                const duration = Math.max(1500, sequence.length * 700);
                timer = setTimeout(() => setPhase('input'), duration);
            });
            return () => {
                cancelled = true;
                if (timer)
                    clearTimeout(timer);
            };
        }
        if (phase === 'input')
            speakText(gt.inputSpeech);
        if (phase === 'won') {
            speakText(gt.winSpeech);
            logGameResult({ gameType: 'color-sequence', difficulty: level, accuracy: 100 });
        }
        if (phase === 'lost') {
            speakText(gt.loseSpeech);
            logGameResult({ gameType: 'color-sequence', difficulty: level, accuracy: 0, completed: false });
        }
    }, [phase, sequence, speakText, gt]);
    const startRound = (nextLevel) => {
        setLevel(nextLevel);
        setSequence(generateSequence(nextLevel + 2));
        setUserInput([]);
        setPhase('memorize');
    };
    const handleColorPick = (id) => {
        if (phase !== 'input')
            return;
        const next = [...userInput, id];
        setUserInput(next);
        const idx = next.length - 1;
        if (next[idx] !== sequence[idx]) {
            setPhase('lost');
            return;
        }
        if (next.length === sequence.length) {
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

      <div className="rounded-2xl border border-line200 bg-surface-muted/50 p-6 text-center">
        {phase === 'memorize' && (<div className="space-y-3">
            <p className="text-sm font-bold uppercase tracking-wider text-primary-dark">Memorize this sequence</p>
            <div className="flex flex-wrap justify-center gap-3">
              {sequence.map((id, i) => {
                const c = COLORS.find((x) => x.id === id);
                return <div key={i} className={`h-12 w-12 rounded-xl ${c.bg} shadow-sm`} title={c.label}/>;
            })}
            </div>
          </div>)}

        {phase === 'input' && (<div className="space-y-3">
            <p className="text-sm font-bold uppercase tracking-wider text-ink-muted">
              Your turn ({userInput.length} / {sequence.length})
            </p>
            <div className="flex min-h-12 flex-wrap justify-center gap-3">
              {userInput.map((id, i) => {
                const c = COLORS.find((x) => x.id === id);
                return <div key={i} className={`h-10 w-10 rounded-xl ${c.bg}`}/>;
            })}
            </div>
          </div>)}

        {phase === 'won' && (<div className="space-y-3">
            <p className="text-lg font-bold text-primary-dark">Great memory! You got all {sequence.length} colors right.</p>
            <button type="button" onClick={() => startRound(level + 1)} className="rounded-control bg-primary px-5 py-2 text-sm font-bold text-ink-inverse hover:bg-primary-dark">
              Next Level
            </button>
          </div>)}

        {phase === 'lost' && (<div className="space-y-3">
            <p className="text-lg font-bold text-rose-600">Not quite! Try again.</p>
            <button type="button" onClick={() => startRound(level)} className="rounded-control border border-line200 bg-white px-5 py-2 text-sm font-bold hover:bg-surface-muted">
              Retry Level {level}
            </button>
          </div>)}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {COLORS.map((c) => (<button key={c.id} type="button" disabled={phase !== 'input'} onClick={() => handleColorPick(c.id)} className={`flex h-20 items-center justify-center rounded-xl text-base font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-40 ${c.bg}`}>
            {c.label}
          </button>))}
      </div>
    </div>);
}
