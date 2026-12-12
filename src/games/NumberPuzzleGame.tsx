import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { arenaAudio } from '../lib/audio.ts';
import { isSolvedFifteenBoard, type SessionSubmissionPayload } from '../shared/scoring.ts';

interface NumberPuzzleGameProps {
  initialBoard: number[];
  onFinish: (proof: SessionSubmissionPayload['puzzleProof'], durationMs: number) => void;
  onRestartSession: () => void;
}

export function NumberPuzzleGame({
  initialBoard,
  onFinish,
  onRestartSession,
}: NumberPuzzleGameProps) {
  const [phase, setPhase] = useState<'TITLE_MENU' | 'PLAYING'>('TITLE_MENU');
  const [board, setBoard] = useState<number[]>(initialBoard);
  const [moves, setMoves] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [muted, setMuted] = useState(arenaAudio.isMuted());

  const startedAtRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    setBoard(initialBoard);
  }, [initialBoard]);

  const startRound = () => {
    setBoard(initialBoard);
    setMoves(0);
    setElapsedMs(0);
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

  const emptyIndex = board.indexOf(0);

  const canMoveTile = useCallback(
    (tileIdx: number) => {
      const r1 = Math.floor(tileIdx / 4);
      const c1 = tileIdx % 4;
      const r2 = Math.floor(emptyIndex / 4);
      const c2 = emptyIndex % 4;
      return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
    },
    [emptyIndex],
  );

  const slideTile = useCallback(
    (tileIdx: number) => {
      if (phase !== 'PLAYING' || finishedRef.current) return;
      if (!canMoveTile(tileIdx)) return;

      arenaAudio.playMove();
      const next = [...board];
      [next[tileIdx], next[emptyIndex]] = [next[emptyIndex], next[tileIdx]];
      const nextMoves = moves + 1;
      setBoard(next);
      setMoves(nextMoves);

      if (isSolvedFifteenBoard(next)) {
        finishedRef.current = true;
        const duration = Math.max(2000, Date.now() - startedAtRef.current);
        arenaAudio.playVictory();
        window.setTimeout(() => {
          onFinish({ board: next, moves: nextMoves }, duration);
        }, 200);
      }
    },
    [phase, canMoveTile, board, emptyIndex, moves, onFinish],
  );

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const row = Math.floor(emptyIndex / 4);
      const col = emptyIndex % 4;
      let targetIdx = -1;
      if (e.key === 'ArrowUp' && row < 3) targetIdx = emptyIndex + 4;
      else if (e.key === 'ArrowDown' && row > 0) targetIdx = emptyIndex - 4;
      else if (e.key === 'ArrowLeft' && col < 3) targetIdx = emptyIndex + 1;
      else if (e.key === 'ArrowRight' && col > 0) targetIdx = emptyIndex - 1;
      if (targetIdx !== -1) {
        e.preventDefault();
        slideTile(targetIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, emptyIndex, slideTile]);

  const inPlaceCount = useMemo(
    () => board.filter((val, idx) => idx < 15 && val === idx + 1).length,
    [board],
  );

  if (phase === 'TITLE_MENU') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-8 text-center space-y-6">
        <h2 className="font-display text-2xl font-bold text-white">Number Puzzle (4×4 Matrix)</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Slide tiles into ascending order from 1 to 15 with the empty slot in the bottom-right
          corner. Every board is generated with parity verification for guaranteed solvability.
        </p>
        <button
          type="button"
          onClick={startRound}
          className="rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
        >
          Start Matrix Puzzle
        </button>
        <p className="text-xs text-slate-400">Click adjacent tiles or use Arrow keys</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0F172E] px-4 py-3">
        <div className="flex items-center gap-5 text-sm">
          <div>
            <span className="text-xs text-slate-400 mr-1.5">Moves</span>
            <span className="font-mono font-semibold text-white tabular-nums">{moves}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-1.5">Aligned</span>
            <span className="font-mono font-semibold text-emerald-400 tabular-nums">
              {inPlaceCount}/15
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-1.5">Time</span>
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
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2.5 rounded-2xl border border-slate-800 bg-[#0A1124] p-3.5">
        {board.map((tile, idx) => {
          if (tile === 0) {
            return (
              <div
                key="empty"
                aria-hidden="true"
                className="aspect-square rounded-xl border border-dashed border-slate-800/80 bg-[#060B18]"
              />
            );
          }
          const movable = canMoveTile(idx);
          const aligned = tile === idx + 1;
          return (
            <button
              key={tile}
              type="button"
              onClick={() => slideTile(idx)}
              disabled={!movable}
              className={`aspect-square min-h-[60px] rounded-xl border font-mono text-2xl font-bold tabular-nums transition-all duration-150 ${
                aligned
                  ? 'border-[#38BDF8]/60 bg-[#152347] text-white'
                  : 'border-slate-700 bg-[#0F172E] text-slate-200'
              } ${
                movable
                  ? 'hover:border-[#38BDF8] hover:-translate-y-0.5 cursor-pointer'
                  : 'cursor-default opacity-90'
              }`}
            >
              {tile}
            </button>
          );
        })}
      </div>
    </div>
  );
}
