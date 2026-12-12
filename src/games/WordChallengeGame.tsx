import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Lightbulb, Shuffle, Volume2, VolumeX } from 'lucide-react';
import { arenaAudio } from '../lib/audio.ts';
import type { SessionSubmissionPayload } from '../shared/scoring.ts';

interface WordChallengeGameProps {
  sessionId: string;
  sessionToken: string;
  letters: string[];
  hintTheme: string;
  totalValidCount: number;
  pangramLength: number;
  onFinish: (
    proof: SessionSubmissionPayload['wordProof'],
    durationMs: number,
    extraContext?: { wordsFound?: number },
  ) => void;
}

export function WordChallengeGame({
  sessionId,
  sessionToken,
  letters: initialLetters,
  hintTheme,
  totalValidCount,
  pangramLength,
  onFinish,
}: WordChallengeGameProps) {
  const [phase, setPhase] = useState<'TITLE_MENU' | 'PLAYING'>('TITLE_MENU');
  const [rack, setRack] = useState<string[]>(initialLetters);
  const [usedIndices, setUsedIndices] = useState<number[]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [liveScore, setLiveScore] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' | 'info' } | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState(90);
  const [checking, setChecking] = useState(false);
  const [muted, setMuted] = useState(arenaAudio.isMuted());

  const startedAtRef = useRef(0);
  const finishedRef = useRef(false);
  const foundWordsRef = useRef<string[]>([]);
  const hintsUsedRef = useRef(0);

  useEffect(() => {
    setRack(initialLetters);
  }, [initialLetters]);

  const currentGuess = usedIndices.map((idx) => rack[idx]).join('');

  const completeRound = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const duration = Math.max(2000, Date.now() - startedAtRef.current);
    arenaAudio.playVictory();
    onFinish(
      {
        foundWords: foundWordsRef.current,
        hintsUsed: hintsUsedRef.current,
      },
      duration,
      { wordsFound: foundWordsRef.current.length },
    );
  }, [onFinish]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          completeRound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, completeRound]);

  const startRound = () => {
    setUsedIndices([]);
    setFoundWords([]);
    foundWordsRef.current = [];
    setLiveScore(0);
    setHintsUsed(0);
    hintsUsedRef.current = 0;
    setFeedback(null);
    setTimeLeftSec(90);
    finishedRef.current = false;
    startedAtRef.current = Date.now();
    setPhase('PLAYING');
  };

  const shuffleRack = () => {
    setUsedIndices([]);
    setRack((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
    arenaAudio.playFlip();
  };

  const submitWord = useCallback(async () => {
    if (checking || finishedRef.current) return;
    const word = currentGuess.trim().toUpperCase();
    if (word.length < 3) {
      setFeedback({ text: 'Words must be at least 3 letters long.', tone: 'err' });
      arenaAudio.playError();
      return;
    }
    if (foundWordsRef.current.includes(word)) {
      setFeedback({ text: `${word} has already been found.`, tone: 'info' });
      setUsedIndices([]);
      return;
    }

    setChecking(true);
    try {
      const res = await fetch('/api/sessions/word-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, sessionToken, word }),
      });
      const data = (await res.json()) as {
        valid: boolean;
        isPangram?: boolean;
        wordPoints?: number;
      };
      if (data.valid) {
        arenaAudio.playMatch();
        const nextList = [word, ...foundWordsRef.current];
        foundWordsRef.current = nextList;
        setFoundWords(nextList);
        setLiveScore((s) => s + (data.wordPoints || 0));
        setFeedback({
          text: data.isPangram
            ? `Pangram! ${word} (+${data.wordPoints} pts)`
            : `Valid word: ${word} (+${data.wordPoints} pts)`,
          tone: 'ok',
        });
      } else {
        arenaAudio.playError();
        setFeedback({ text: `${word} is not in this puzzle’s word list.`, tone: 'err' });
      }
    } catch {
      setFeedback({ text: 'Unable to verify word right now.', tone: 'err' });
    } finally {
      setUsedIndices([]);
      setChecking(false);
    }
  }, [checking, currentGuess, sessionId, sessionToken]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void submitWord();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setUsedIndices((prev) => prev.slice(0, -1));
      } else if (e.key === ' ') {
        e.preventDefault();
        shuffleRack();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        const ch = e.key.toUpperCase();
        const availableIdx = rack.findIndex((letter, idx) => letter === ch && !usedIndices.includes(idx));
        if (availableIdx !== -1) {
          arenaAudio.playFlip();
          setUsedIndices((prev) => [...prev, availableIdx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, rack, usedIndices, submitWord]);

  const revealHint = () => {
    if (hintsUsed >= 2) return;
    const nextCount = hintsUsed + 1;
    setHintsUsed(nextCount);
    hintsUsedRef.current = nextCount;
    if (nextCount === 1) {
      setFeedback({ text: `Theme Hint: ${hintTheme} (-75 pts)`, tone: 'info' });
    } else {
      setFeedback({
        text: `Pangram Hint: Uses all ${pangramLength} rack letters (${totalValidCount} words total in set)`,
        tone: 'info',
      });
    }
  };

  if (phase === 'TITLE_MENU') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-8 text-center space-y-6">
        <h2 className="font-display text-2xl font-bold text-white">Word Challenge</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Form valid 3-to-7 letter English words from the 7-letter tactical rack in 90 seconds.
          Every word is validated live against the server dictionary, and using all 7 letters awards
          a +450 pt pangram bonus.
        </p>
        <button
          type="button"
          onClick={startRound}
          className="rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
        >
          Start 90s Word Sprint
        </button>
        <p className="text-xs text-slate-400">Type letters or tap tiles · Space to shuffle · Enter to submit</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0F172E] px-4 py-3">
        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-xs text-slate-400 mr-2">Time</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                timeLeftSec <= 15 ? 'text-amber-400' : 'text-[#38BDF8]'
              }`}
            >
              {timeLeftSec}s
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-2">Words</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {foundWords.length}/{totalValidCount}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-2">Points</span>
            <span className="font-mono font-semibold text-[#A78BFA] tabular-nums">{liveScore}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={revealHint}
            disabled={hintsUsed >= 2}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#A78BFA] disabled:opacity-40"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
            <span>Hint ({2 - hintsUsed})</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted(arenaAudio.toggleMute())}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0A1124] text-slate-300 hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Active Word Builder */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F172E] p-6 space-y-6">
        <div className="flex min-h-[56px] items-center justify-center rounded-xl border border-slate-800 bg-[#0A1124] px-4">
          {currentGuess ? (
            <span className="font-mono text-2xl font-bold tracking-[0.25em] text-white">
              {currentGuess}
            </span>
          ) : (
            <span className="text-sm text-slate-500">Select letters or type a word...</span>
          )}
        </div>

        {feedback && (
          <p
            className={`text-center text-xs font-medium ${
              feedback.tone === 'ok'
                ? 'text-emerald-400'
                : feedback.tone === 'err'
                  ? 'text-red-400'
                  : 'text-[#38BDF8]'
            }`}
          >
            {feedback.text}
          </p>
        )}

        {/* 7-Letter Tile Rack */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {rack.map((letter, idx) => {
            const used = usedIndices.includes(idx);
            return (
              <button
                key={`${letter}-${idx}`}
                type="button"
                disabled={used}
                onClick={() => {
                  arenaAudio.playFlip();
                  setUsedIndices((prev) => [...prev, idx]);
                }}
                className={`h-13 w-12 rounded-xl border font-mono text-xl font-bold transition-all ${
                  used
                    ? 'border-slate-800 bg-[#060B18] text-slate-600'
                    : 'border-slate-700 bg-[#15203E] text-white hover:border-[#38BDF8] hover:-translate-y-0.5'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setUsedIndices((prev) => prev.slice(0, -1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1124] px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <Delete className="h-3.5 w-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={shuffleRack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1124] px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={() => void submitWord()}
            disabled={checking || currentGuess.length < 3}
            className="rounded-lg bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            Submit Word
          </button>
          <button
            type="button"
            onClick={completeRound}
            className="rounded-lg border border-[#7C3AED]/60 bg-[#7C3AED]/15 px-4 py-2 text-xs font-semibold text-[#A78BFA] hover:bg-[#7C3AED]/25"
          >
            Finish & Verify
          </button>
        </div>

        {/* Discovered Words */}
        <div className="border-t border-slate-800 pt-4">
          <p className="text-xs font-medium text-slate-400 mb-2">
            Verified Words Found ({foundWords.length})
          </p>
          {foundWords.length === 0 ? (
            <p className="text-xs text-slate-500">No words submitted yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {foundWords.map((w) => (
                <span key={w} className="font-mono text-xs text-slate-200">
                  {w}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
