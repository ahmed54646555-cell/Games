import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { arenaAudio } from '../lib/audio.ts';
import type { SessionSubmissionPayload } from '../shared/scoring.ts';

interface PublicMathRound {
  id: number;
  prompt: string;
  options: number[];
}

interface MathChallengeGameProps {
  rounds: PublicMathRound[];
  onFinish: (proof: SessionSubmissionPayload['mathProof'], durationMs: number) => void;
}

export function MathChallengeGame({ rounds, onFinish }: MathChallengeGameProps) {
  const [phase, setPhase] = useState<'TITLE_MENU' | 'PLAYING'>('TITLE_MENU');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ id: number; selected: number | null }[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [muted, setMuted] = useState(arenaAudio.isMuted());

  const startedAtRef = useRef(0);
  const finishedRef = useRef(false);

  const startRound = () => {
    setCurrentIndex(0);
    setAnswers([]);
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

  const submitAnswer = useCallback(
    (optionValue: number) => {
      if (phase !== 'PLAYING' || finishedRef.current) return;
      const current = rounds[currentIndex];
      if (!current) return;

      arenaAudio.playMove();
      const nextAnswers = [...answers, { id: current.id, selected: optionValue }];
      setAnswers(nextAnswers);

      if (currentIndex + 1 >= rounds.length) {
        finishedRef.current = true;
        const duration = Math.max(2000, Date.now() - startedAtRef.current);
        arenaAudio.playVictory();
        onFinish({ answers: nextAnswers }, duration);
      } else {
        setCurrentIndex((idx) => idx + 1);
      }
    },
    [phase, rounds, currentIndex, answers, onFinish],
  );

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && rounds[currentIndex]?.options[idx] !== undefined) {
        e.preventDefault();
        submitAnswer(rounds[currentIndex].options[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, rounds, currentIndex, submitAnswer]);

  if (phase === 'TITLE_MENU') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-8 text-center space-y-6">
        <h2 className="font-display text-2xl font-bold text-white">Math Challenge</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Solve {rounds.length} progressive mental arithmetic expressions across addition,
          subtraction, multiplication, division, and order of operations. Every answer is graded
          server-side.
        </p>
        <button
          type="button"
          onClick={startRound}
          className="rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
        >
          Start {rounds.length}-Round Sprint
        </button>
        <p className="text-xs text-slate-400">Click choice buttons or press keys 1–4</p>
      </div>
    );
  }

  const question = rounds[currentIndex];
  const progressPct = Math.round(((currentIndex + 1) / Math.max(1, rounds.length)) * 100);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0F172E] px-4 py-3">
        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-xs text-slate-400 mr-2">Round</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {currentIndex + 1}/{rounds.length}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 mr-2">Elapsed</span>
            <span className="font-mono font-semibold text-[#38BDF8] tabular-nums">
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMuted(arenaAudio.toggleMute())}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0A1124] text-slate-300 hover:text-white"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Progress Line */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-[#2563EB] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      {question && (
        <div className="rounded-2xl border border-slate-800 bg-[#0F172E] p-8 text-center space-y-8">
          <div className="space-y-2">
            <p className="text-xs text-slate-400">Evaluate Expression</p>
            <p className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-white tabular-nums">
              {question.prompt}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {question.options.map((opt, idx) => (
              <button
                key={`${question.id}-${opt}-${idx}`}
                type="button"
                onClick={() => submitAnswer(opt)}
                className="group relative flex min-h-[56px] items-center justify-center rounded-xl border border-slate-700 bg-[#0A1124] px-4 py-3 font-mono text-xl font-semibold text-white hover:border-[#38BDF8] hover:bg-[#15203E] transition-colors tabular-nums"
              >
                <span className="absolute left-3 top-2 text-[11px] font-normal text-slate-500 group-hover:text-[#38BDF8]">
                  {idx + 1}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
