import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { getAuthHeaders } from '../lib/firebase.ts';
import { recordVerifiedScoreAndProgress, type UnlockedAchievement } from '../lib/firestoreService.ts';
import type { GameSlug } from '../shared/catalog.ts';
import type { SessionSubmissionPayload } from '../shared/scoring.ts';
import { MemoryMatchGame } from '../games/MemoryMatchGame.tsx';
import { MathChallengeGame } from '../games/MathChallengeGame.tsx';
import { NumberPuzzleGame } from '../games/NumberPuzzleGame.tsx';
import { WordChallengeGame } from '../games/WordChallengeGame.tsx';
import { DailyPhaserGame } from '../games/DailyPhaserGame.tsx';
import { AdSenseSlot } from '../components/AdSenseSlot.tsx';
import type { AppRoute } from '../components/Navbar.tsx';

interface GameArenaPageProps {
  slug: string;
  isDaily?: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenAuthModal: () => void;
}

interface StartedSession {
  sessionId: string;
  sessionToken: string;
  seed: string;
  gameSlug: GameSlug;
  startedAt: number;
  challengeData: Record<string, unknown>;
}

interface VerifiedOutcome {
  score: number;
  accuracy: number;
  xpEarned: number;
  durationMs: number;
  savedToAccount: boolean;
  newlyUnlocked: UnlockedAchievement[];
  extraReview?: { allValidWords: string[]; pangram: string };
}

export function GameArenaPage({
  slug,
  isDaily = false,
  onNavigate,
  onOpenAuthModal,
}: GameArenaPageProps) {
  const { games, user, profile, settings, setProfileState } = useAuth();
  const game = games.find((g) => g.slug === slug);

  const [session, setSession] = useState<StartedSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [outcome, setOutcome] = useState<VerifiedOutcome | null>(null);

  const startNewSession = useCallback(async () => {
    if (!game) return;
    setLoading(true);
    setError(null);
    setOutcome(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(await getAuthHeaders()),
      };
      const res = await fetch('/api/sessions/start', {
        method: 'POST',
        headers,
        body: JSON.stringify({ gameSlug: game.slug, isDaily }),
      });
      const data = (await res.json()) as StartedSession & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not initialize game session.');
      }
      setSession(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start session.');
    } finally {
      setLoading(false);
    }
  }, [game, isDaily]);

  useEffect(() => {
    void startNewSession();
  }, [startNewSession]);

  const handleGameComplete = useCallback(
    async (
      partialProof: Partial<SessionSubmissionPayload>,
      durationMs: number,
      extraContext?: { moves?: number; wordsFound?: number },
    ) => {
      if (!session || !game) return;
      setVerifying(true);
      setError(null);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          ...(await getAuthHeaders()),
        };
        const res = await fetch('/api/sessions/finish', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            sessionId: session.sessionId,
            sessionToken: session.sessionToken,
            gameSlug: session.gameSlug,
            seed: session.seed,
            durationMs,
            ...partialProof,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          verified?: boolean;
          score: number;
          accuracy: number;
          xpEarned: number;
          durationMs: number;
          sessionToken: string;
          extraReview?: { allValidWords: string[]; pangram: string };
        };

        if (!res.ok || !data.verified) {
          throw new Error(data.error || 'Server verification rejected this score.');
        }

        let savedToAccount = false;
        let newlyUnlocked: UnlockedAchievement[] = [];

        if (user && profile && !profile.isBanned) {
          const saved = await recordVerifiedScoreAndProgress({
            profile,
            game,
            score: data.score,
            accuracy: data.accuracy,
            durationMs: data.durationMs,
            xpEarned: data.xpEarned,
            isDaily: isDaily || game.slug === 'daily-challenge',
            sessionToken: data.sessionToken,
            extraContext,
          });
          setProfileState(saved.updatedProfile);
          newlyUnlocked = saved.newlyUnlocked;
          savedToAccount = true;
        }

        setOutcome({
          score: data.score,
          accuracy: data.accuracy,
          xpEarned: data.xpEarned,
          durationMs: data.durationMs,
          savedToAccount,
          newlyUnlocked,
          extraReview: data.extraReview,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Score verification failed.');
      } finally {
        setVerifying(false);
      }
    },
    [session, game, user, profile, isDaily, setProfileState],
  );

  if (!game) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Game Not Found</h1>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'games' })}
          className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  if (settings.maintenanceMode) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Arena Maintenance Active</h1>
        <p className="text-sm text-slate-300">
          Ranked game sessions are temporarily paused while administrators update platform settings.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Arena Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'games' })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0F172E] px-3 py-2 text-xs font-medium text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Catalog</span>
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
              {game.title}
            </h1>
            <p className="text-xs text-slate-400">
              {game.category} · {game.difficulty} · {game.controlsHint}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-[#38BDF8]" />
          <span>Server-Verified Session</span>
        </div>
      </div>

      {/* Main Playfield */}
      {loading ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-12 text-center">
          <p className="text-sm text-slate-300">Initializing verified game session...</p>
        </div>
      ) : error ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-red-500/40 bg-red-950/30 p-8 text-center space-y-4">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={() => void startNewSession()}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
          >
            Retry Session
          </button>
        </div>
      ) : verifying ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-12 text-center">
          <p className="text-sm text-[#38BDF8]">Verifying solution and computing XP...</p>
        </div>
      ) : outcome ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0F172E] p-8 space-y-6">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            <span>Server-Verified Match Complete</span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-y border-slate-800 py-5">
            <div>
              <p className="text-xs text-slate-400">Score</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {outcome.score.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Accuracy</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#38BDF8] tabular-nums">
                {outcome.accuracy}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">XP Earned</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#A78BFA] tabular-nums">
                +{outcome.xpEarned}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Time</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-200 tabular-nums">
                {(outcome.durationMs / 1000).toFixed(1)}s
              </p>
            </div>
          </div>

          {outcome.newlyUnlocked.length > 0 && (
            <div className="rounded-xl border border-[#7C3AED]/40 bg-[#7C3AED]/10 p-4 space-y-2">
              <p className="text-xs font-semibold text-[#A78BFA] flex items-center gap-1.5">
                <Award className="h-4 w-4" />
                <span>Achievements Unlocked</span>
              </p>
              {outcome.newlyUnlocked.map((ach) => (
                <p key={ach.id} className="text-xs text-slate-200">
                  {ach.title} (+{ach.xpReward} XP) — {ach.description}
                </p>
              ))}
            </div>
          )}

          {outcome.extraReview && (
            <div className="rounded-xl border border-slate-800 bg-[#0A1124] p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-300">
                Full Puzzle Dictionary ({outcome.extraReview.allValidWords.length} words · Pangram:{' '}
                <span className="text-[#38BDF8] font-mono">{outcome.extraReview.pangram}</span>)
              </p>
              <p className="text-xs font-mono leading-relaxed text-slate-400">
                {outcome.extraReview.allValidWords.join(' · ')}
              </p>
            </div>
          )}

          {!outcome.savedToAccount && (
            <div className="rounded-xl border border-slate-800 bg-[#0A1124] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-300">
                Sign in with Google to persist scores, grow your daily streak, and enter global
                leaderboards.
              </p>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void startNewSession()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'leaderboard' })}
              className="rounded-lg border border-slate-700 bg-[#0A1124] px-4 py-2.5 text-sm font-medium text-slate-200 hover:text-white"
            >
              View Leaderboard
            </button>
            {user && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'dashboard' })}
                className="rounded-lg border border-slate-700 bg-[#0A1124] px-4 py-2.5 text-sm font-medium text-slate-200 hover:text-white"
              >
                Dashboard
              </button>
            )}
          </div>
        </div>
      ) : (
        session && (
          <div>
            {session.gameSlug === 'memory-match' && (
              <MemoryMatchGame
                seed={session.seed}
                onRestartSession={() => void startNewSession()}
                onFinish={(proof, dur) => void handleGameComplete({ memoryProof: proof }, dur)}
              />
            )}
            {session.gameSlug === 'math-challenge' && (
              <MathChallengeGame
                rounds={
                  (session.challengeData.rounds as {
                    id: number;
                    prompt: string;
                    options: number[];
                  }[]) || []
                }
                onFinish={(proof, dur) => void handleGameComplete({ mathProof: proof }, dur)}
              />
            )}
            {session.gameSlug === 'number-puzzle' && (
              <NumberPuzzleGame
                initialBoard={(session.challengeData.initialBoard as number[]) || []}
                onRestartSession={() => void startNewSession()}
                onFinish={(proof, dur) =>
                  void handleGameComplete({ puzzleProof: proof }, dur, { moves: proof?.moves })
                }
              />
            )}
            {session.gameSlug === 'word-challenge' && (
              <WordChallengeGame
                sessionId={session.sessionId}
                sessionToken={session.sessionToken}
                letters={(session.challengeData.letters as string[]) || []}
                hintTheme={String(session.challengeData.hintTheme || 'General')}
                totalValidCount={Number(session.challengeData.totalValidCount || 15)}
                pangramLength={Number(session.challengeData.pangramLength || 7)}
                onFinish={(proof, dur, extra) =>
                  void handleGameComplete({ wordProof: proof }, dur, extra)
                }
              />
            )}
            {session.gameSlug === 'daily-challenge' && (
              <DailyPhaserGame
                seed={session.seed}
                targetScore={Number(session.challengeData.targetScore || 2200)}
                onFinish={(proof, dur) => void handleGameComplete({ dailyProof: proof }, dur)}
              />
            )}
          </div>
        )
      )}

      {/* AdSense slot strictly separated well below gameplay controls */}
      <div className="mt-16">
        <AdSenseSlot slotLabel="Below-Arena Separated Display Slot (728×90)" format="leaderboard" />
      </div>
    </div>
  );
}
