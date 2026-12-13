import { useState, useEffect } from 'react';
import { logGameResult } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';
const SYMBOLS = ['🌸', '🌻', '🍎', '🦋', '🌙', '⭐', '🎵', '🍀'];
function createDeck() {
    const pairs = [...SYMBOLS.slice(0, 6), ...SYMBOLS.slice(0, 6)];
    for (let i = pairs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    return pairs.map((symbol, id) => ({ id, symbol, flipped: false, matched: false }));
}
export default function MatchPairsGame({ onBack }) {
    const { t, speakText } = useLanguage();
    const gt = t.games['match-pairs'];
    const [cards, setCards] = useState(createDeck);
    const [selected, setSelected] = useState([]);
    const [moves, setMoves] = useState(0);
    const [locked, setLocked] = useState(false);
    const matchedCount = cards.filter((c) => c.matched).length;
    const won = matchedCount === cards.length;
    useEffect(() => {
        speakText(gt.startSpeech);
    }, [speakText, gt.startSpeech]);
    useEffect(() => {
        if (won) {
            speakText(gt.winSpeech);
            logGameResult({ gameType: 'match-pairs', difficulty: 1, accuracy: 100 });
        }
    }, [won, speakText, gt.winSpeech]);
    useEffect(() => {
        if (selected.length !== 2)
            return;
        setLocked(true);
        const [a, b] = selected;
        const match = cards[a].symbol === cards[b].symbol;
        const timer = setTimeout(() => {
            setCards((prev) => prev.map((c, idx) => {
                if (idx !== a && idx !== b)
                    return c;
                return match ? { ...c, matched: true, flipped: true } : { ...c, flipped: false };
            }));
            setSelected([]);
            setLocked(false);
        }, match ? 350 : 800);
        return () => clearTimeout(timer);
    }, [selected, cards]);
    const handleFlip = (index) => {
        if (locked || cards[index].flipped || cards[index].matched)
            return;
        setCards((prev) => prev.map((c, i) => (i === index ? { ...c, flipped: true } : c)));
        const next = [...selected, index];
        setSelected(next);
        if (next.length === 2)
            setMoves((m) => m + 1);
    };
    const reset = () => {
        setCards(createDeck());
        setSelected([]);
        setMoves(0);
        setLocked(false);
    };
    return (<div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-medium text-ink">{gt.title}</h2>
          <p className="text-sm text-ink-muted">{gt.description}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-control bg-surface-muted px-3 py-1.5 text-sm font-bold">{t.moves}: {moves}</span>
          <button type="button" onClick={reset} className="rounded-control border border-line200 bg-white px-3.5 py-1.5 text-sm font-bold hover:bg-surface-muted">
            {t.restart}
          </button>
          <button type="button" onClick={onBack} className="rounded-control bg-primary px-4 py-1.5 text-sm font-bold text-ink-inverse hover:bg-primary-dark">
            {t.back}
          </button>
        </div>
      </div>

      {won && (<div className="rounded-xl border border-primary/40 bg-primary/10 p-4 text-center">
          <p className="text-lg font-bold text-primary-dark">Well done! You matched all pairs in {moves} moves.</p>
        </div>)}

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {cards.map((card, idx) => {
            const revealed = card.flipped || card.matched;
            return (<button key={card.id} type="button" onClick={() => handleFlip(idx)} className={`flex h-24 items-center justify-center rounded-xl border text-3xl font-bold transition ${card.matched
                    ? 'border-primary/40 bg-primary/15'
                    : revealed
                        ? 'border-primary bg-white shadow-sm'
                        : 'border-line200 bg-surface-muted hover:bg-line200/50'}`}>
              {revealed ? card.symbol : '?'}
            </button>);
        })}
      </div>
    </div>);
}
