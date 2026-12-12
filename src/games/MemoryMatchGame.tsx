import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { arenaAudio } from '../lib/audio.ts';
import { hashSeed, mulberry32, type SessionSubmissionPayload } from '../shared/scoring.ts';

interface MemoryMatchGameProps {
  seed: string;
  onFinish: (proof: SessionSubmissionPayload['memoryProof'], durationMs: number) => void;
  onRestartSession: () => void;
}

interface CardTile {
  id: number;
  symbolId: number;
  matched: boolean;
}

function SigilSvg({ symbolId }: { symbolId: number }) {
  const stroke = symbolId % 2 === 0 ? '#38BDF8' : '#A78BFA';
  switch (symbolId % 12) {
    case 0:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <polygon points="20,4 35,20 20,36 5,20" fill="none" stroke={stroke} strokeWidth="2.4" />
          <circle cx="20" cy="20" r="4" fill={stroke} />
        </svg>
      );
    case 1:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <circle cx="20" cy="20" r="13" fill="none" stroke={stroke} strokeWidth="2.4" />
          <circle cx="20" cy="20" r="5" fill="none" stroke={stroke} strokeWidth="2.4" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <polygon points="20,5 34,32 6,32" fill="none" stroke={stroke} strokeWidth="2.4" />
          <line x1="20" y1="14" x2="20" y2="27" stroke={stroke} strokeWidth="2.4" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <rect x="8" y="8" width="24" height="24" rx="4" fill="none" stroke={stroke} strokeWidth="2.4" />
          <line x1="8" y1="20" x2="32" y2="20" stroke={stroke} strokeWidth="2" />
          <line x1="20" y1="8" x2="20" y2="32" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <path d="M20 5L33 12.5V27.5L20 35L7 27.5V12.5L20 5Z" fill="none" stroke={stroke} strokeWidth="2.4" />
          <circle cx="20" cy="20" r="4" fill={stroke} />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <line x1="8" y1="8" x2="32" y2="32" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="32" y1="8" x2="8" y2="32" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 6:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <path d="M6 24C12 12 28 12 34 24" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 30C15 22 25 22 30 30" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 7:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <circle cx="13" cy="13" r="4" fill={stroke} />
          <circle cx="27" cy="13" r="4" fill={stroke} />
          <circle cx="13" cy="27" r="4" fill={stroke} />
          <circle cx="27" cy="27" r="4" fill={stroke} />
        </svg>
      );
    case 8:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <path d="M20 6V34M6 20H34" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="20" cy="20" r="7" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 9:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <polygon points="20,4 24,15 36,15 26,22 30,34 20,27 10,34 14,22 4,15 16,15" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 10:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <rect x="7" y="13" width="26" height="14" rx="7" fill="none" stroke={stroke} strokeWidth="2.4" />
          <circle cx="20" cy="20" r="3" fill={stroke} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <path d="M8 28L16 12L24 24L32 10" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function MemoryMatchGame({ seed, onFinish, onRestartSession }: MemoryMatchGameProps) {
  const [phase, setPhase] = useState<'TITLE_MENU' | 'PLAYING'>('TITLE_MENU');
  const [pairsCount, setPairsCount] = useState<8 | 12>(8);
  const [cards, setCards] = useState<CardTile[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [flips, setFlips] = useState(0);
  const [mismatches, setMismatches] = useState(0);
  const [combo, setCombo] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [locked, setLocked] = useState(false);
  const [muted, setMuted] = useState(arenaAudio.isMuted());

  const startedAtRef = useRef<number>(0);
  const finishedRef = useRef(false);

  const buildDeck = useCallback(
    (pairs: 8 | 12) => {
      const rng = mulberry32(hashSeed(`${seed}-${pairs}`));
      const pool: CardTile[] = [];
      for (let i = 0; i < pairs; i++) {
        pool.push({ id: i * 2, symbolId: i, matched: false });
        pool.push({ id: i * 2 + 1, symbolId: i, matched: false });
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool;
    },
    [seed],
  );

  const startRound = (pairs: 8 | 12) => {
    setPairsCount(pairs);
    setCards(buildDeck(pairs));
    setFlippedIndices([]);
    setFlips(0);
    setMismatches(0);
    setCombo(0);
    setElapsedMs(0);
    setLocked(false);
    finishedRef.current = false;
    startedAtRef.current = Date.now();
    setPhase('PLAYING');
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      if (!finishedRef.current) {
        setElapsedMs(Date.now() - startedAtRef.current);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r' && phase === 'PLAYING') {
        onRestartSession();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, onRestartSession]);

  const matchedPairs = useMemo(() => cards.filter((c) => c.matched).length / 2, [cards]);

  const handleFlip = (index: number) => {
    if (locked || finishedRef.current) return;
    if (cards[index].matched || flippedIndices.includes(index)) return;

    arenaAudio.playFlip();
    const nextFlipped = [...flippedIndices, index];
    const nextFlips = flips + 1;
    setFlippedIndices(nextFlipped);
    setFlips(nextFlips);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const [aIdx, bIdx] = nextFlipped;
      const isMatch = cards[aIdx].symbolId === cards[bIdx].symbolId;

      if (isMatch) {
        arenaAudio.playMatch();
        const nextCards = cards.map((c, idx) =>
          idx === aIdx || idx === bIdx ? { ...c, matched: true } : c,
        );
        setCards(nextCards);
        setFlippedIndices([]);
        setCombo((c) => c + 1);
        setLocked(false);

        const allMatched = nextCards.every((c) => c.matched);
        if (allMatched && !finishedRef.current) {
          finishedRef.current = true;
          const totalDuration = Math.max(2000, Date.now() - startedAtRef.current);
          arenaAudio.playVictory();
          window.setTimeout(() => {
            onFinish(
              {
                pairs: pairsCount,
                flips: nextFlips,
                mismatches,
                completed: true,
              },
              totalDuration,
            );
          }, 260);
        }
      } else {
        arenaAudio.playError();
        setMismatches((m) => m + 1);
        setCombo(0);
        window.setTimeout(() => {
          setFlippedIndices([]);
          setLocked(false);
        }, 520);
      }
    }
  };

  if (phase === 'TITLE_MENU') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-8 text-center space-y-6">
        <h2 className="font-display text-2xl font-bold text-white">Memory Match</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Reveal geometric sigil pairs while minimizing total flips. Consecutive matches raise your
          combo multiplier and final accuracy rating.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => startRound(8)}
            className="rounded-xl border border-slate-700 bg-[#0A1124] p-4 text-left hover:border-[#38BDF8] transition-colors"
          >
            <p className="font-display text-base font-semibold text-white">Standard · 4×4</p>
            <p className="mt-1 text-xs text-slate-400">8 pairs · Fast sprint</p>
          </button>
          <button
            type="button"
            onClick={() => startRound(12)}
            className="rounded-xl border border-slate-700 bg-[#0A1124] p-4 text-left hover:border-[#A78BFA] transition-colors"
          >
            <p className="font-display text-base font-semibold text-white">Competitive · 6×4</p>
            <p className="mt-1 text-xs text-slate-400">12 pairs · +30 Bonus XP</p>
          </button>
        </div>
        <p className="text-xs text-slate-400">Click or tap cards to flip · R to reset board</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Compact Perimeter HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0F172E] px-4 py-3">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-xs text-slate-400 mr-2">Pairs</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {matchedPairs}/{pairsCount}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-2">Flips</span>
            <span className="font-mono font-semibold text-slate-200 tabular-nums">{flips}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-2">Combo</span>
            <span className="font-mono font-semibold text-[#A78BFA] tabular-nums">{combo}×</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-2">Time</span>
            <span className="font-mono font-semibold text-[#38BDF8] tabular-nums">
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted(arenaAudio.toggleMute())}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0A1124] text-slate-300 hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onRestartSession}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>New Seed</span>
          </button>
        </div>
      </div>

      {/* Responsive Card Grid */}
      <div
        className={`mx-auto grid gap-3 ${
          pairsCount === 12
            ? 'max-w-3xl grid-cols-4 sm:grid-cols-6'
            : 'max-w-xl grid-cols-4'
        }`}
      >
        {cards.map((card, idx) => {
          const isOpen = card.matched || flippedIndices.includes(idx);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(idx)}
              disabled={card.matched}
              aria-label={isOpen ? `Symbol ${card.symbolId + 1}` : `Hidden tile ${idx + 1}`}
              className={`aspect-square min-h-[64px] rounded-xl border flex items-center justify-center transition-all duration-150 ${
                card.matched
                  ? 'border-emerald-500/40 bg-emerald-950/25 scale-[0.98]'
                  : isOpen
                    ? 'border-[#38BDF8] bg-[#15203E] scale-[1.02]'
                    : 'border-slate-800 bg-[#0A1124] hover:border-[#38BDF8]/50 hover:bg-[#111B36]'
              }`}
            >
              {isOpen ? (
                <SigilSvg symbolId={card.symbolId} />
              ) : (
                <span className="h-2.5 w-2.5 rounded-sm border border-slate-700 bg-slate-800/70" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
