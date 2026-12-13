import { useState, useRef, useEffect } from 'react';
import { logGameResult } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';
const TOTAL_TARGETS = 10;
const GRID_SIZE = 9;
export default function QuickTapGame({ onBack }) {
    const { t, speakText } = useLanguage();
    const gt = t.games['quick-tap'];
    const [started, setStarted] = useState(false);
    const [finished, setFinished] = useState(false);
    const [target, setTarget] = useState(4);
    const [hits, setHits] = useState(0);
    const [times, setTimes] = useState([]);
    const appearedAt = useRef(Date.now());
    useEffect(() => {
        if (finished) {
            speakText(gt.winSpeech);
            const avg = times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
            logGameResult({ gameType: 'quick-tap', difficulty: 1, accuracy: 100, reactionTimeMs: avg });
        }
    }, [finished, speakText, gt.winSpeech, times]);
    const startGame = () => {
        speakText(gt.startSpeech, () => {
            setStarted(true);
            setFinished(false);
            setHits(0);
            setTimes([]);
            setTarget(Math.floor(Math.random() * GRID_SIZE));
            appearedAt.current = Date.now();
        });
    };
    const handleTap = (idx) => {
        if (!started || finished || idx !== target)
            return;
        const elapsed = Date.now() - appearedAt.current;
        const nextTimes = [...times, elapsed];
        const nextHits = hits + 1;
        setTimes(nextTimes);
        setHits(nextHits);
        if (nextHits >= TOTAL_TARGETS) {
            setFinished(true);
            setStarted(false);
            return;
        }
        let nextTarget = Math.floor(Math.random() * GRID_SIZE);
        if (nextTarget === target)
            nextTarget = (nextTarget + 1) % GRID_SIZE;
        setTarget(nextTarget);
        appearedAt.current = Date.now();
    };
    const avgMs = times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
    return (<div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-medium text-ink">{gt.title}</h2>
          <p className="text-sm text-ink-muted">{gt.description}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-control bg-surface-muted px-3 py-1.5 text-sm font-bold">
            {hits} / {TOTAL_TARGETS}
          </span>
          <button type="button" onClick={onBack} className="rounded-control bg-primary px-4 py-1.5 text-sm font-bold text-ink-inverse hover:bg-primary-dark">
            {t.back}
          </button>
        </div>
      </div>

      {!started && !finished && (<div className="rounded-2xl border border-line200 bg-surface-muted/50 p-8 text-center">
          <button type="button" onClick={startGame} className="rounded-control bg-primary px-6 py-3 text-base font-bold text-ink-inverse hover:bg-primary-dark">
            Start Quick Tap
          </button>
        </div>)}

      {finished && (<div className="space-y-3 rounded-2xl border border-primary/40 bg-primary/10 p-6 text-center">
          <p className="text-xl font-bold text-primary-dark">Finished! Average reaction time: {avgMs} ms</p>
          <button type="button" onClick={startGame} className="rounded-control bg-primary px-5 py-2 text-sm font-bold text-ink-inverse hover:bg-primary-dark">
            Play Again
          </button>
        </div>)}

      {started && (<div className="mx-auto grid max-w-xs grid-cols-3 gap-4">
          {Array.from({ length: GRID_SIZE }).map((_, idx) => {
                const isTarget = idx === target;
                return (<button key={idx} type="button" onClick={() => handleTap(idx)} className={`flex aspect-square items-center justify-center rounded-2xl border transition ${isTarget
                        ? 'border-emerald-500 bg-emerald-500 text-white shadow-md'
                        : 'border-line200 bg-surface-muted'}`}>
                {isTarget ? 'TAP' : ''}
              </button>);
            })}
        </div>)}
    </div>);
}
