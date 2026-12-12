import { useEffect, useState } from 'react';
import { Flag, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  fetchPublicLeaderboard,
  fetchTopScores,
  submitModerationReport,
  type PublicProfile,
  type ScoreRecord,
} from '../lib/firestoreService.ts';
import { AdSenseSlot } from '../components/AdSenseSlot.tsx';

export function LeaderboardPage() {
  const { games, user } = useAuth();
  const [tab, setTab] = useState<'xp' | 'scores'>('xp');
  const [selectedGame, setSelectedGame] = useState<string>('all');
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportTarget, setReportTarget] = useState<ScoreRecord | null>(null);
  const [reportReason, setReportReason] = useState('Suspicious score timing');
  const [reportDetails, setReportDetails] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (tab === 'xp') {
      fetchPublicLeaderboard(30)
        .then((rows) => {
          if (active) setProfiles(rows);
        })
        .catch(() => {
          if (active) setProfiles([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      fetchTopScores(selectedGame === 'all' ? undefined : selectedGame, 30)
        .then((rows) => {
          if (active) setScores(rows);
        })
        .catch(() => {
          if (active) setScores([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [tab, selectedGame]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportTarget) return;
    try {
      await submitModerationReport({
        reporterUid: user.uid,
        targetType: 'score',
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || 'Flagged from leaderboard for review.',
      });
      setReportFeedback('Report submitted to BrainArena moderators.');
      setReportTarget(null);
      setReportDetails('');
    } catch (err) {
      setReportFeedback(err instanceof Error ? err.message : 'Unable to submit report.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white flex items-center gap-3">
            <Trophy className="h-7 w-7 text-[#38BDF8]" />
            <span>Global Leaderboard</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Rankings compiled exclusively from server-verified game sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0A1124] p-1">
            <button
              type="button"
              onClick={() => setTab('xp')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'xp' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Career XP Standings
            </button>
            <button
              type="button"
              onClick={() => setTab('scores')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'scores' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Top Match Scores
            </button>
          </div>

          {tab === 'scores' && (
            <select
              value={selectedGame}
              onChange={(e) => setSelectedGame(e.target.value)}
              aria-label="Filter scores by game"
              className="rounded-lg border border-slate-800 bg-[#0F172E] px-3 py-2 text-sm text-slate-200 focus:border-[#38BDF8] focus:outline-none"
            >
              <option value="all">All Games</option>
              {games.map((g) => (
                <option key={g.slug} value={g.slug}>
                  {g.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {reportFeedback && (
        <div className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
          {reportFeedback}
        </div>
      )}

      <div className="mt-8 overflow-hidden rounded-xl border border-slate-800 bg-[#0F172E]">
        {loading ? (
          <div className="divide-y divide-slate-800/70">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between px-6 py-4">
                <div className="h-4 w-48 rounded bg-slate-800 animate-pulse" />
                <div className="h-4 w-24 rounded bg-slate-800 animate-pulse" />
              </div>
            ))}
          </div>
        ) : tab === 'xp' ? (
          profiles.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-400">
              No ranked players yet. Complete a verified game while signed in to appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-[#0A1124] text-xs text-slate-400">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Rank</th>
                    <th className="px-6 py-3.5 font-medium">Player</th>
                    <th className="px-6 py-3.5 font-medium text-right">Level</th>
                    <th className="px-6 py-3.5 font-medium text-right">Games</th>
                    <th className="px-6 py-3.5 font-medium text-right">Streak</th>
                    <th className="px-6 py-3.5 font-medium text-right">Total Score</th>
                    <th className="px-6 py-3.5 font-medium text-right">Career XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {profiles.map((p, idx) => (
                    <tr key={p.uid} className="hover:bg-[#15203E]/60 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-white">
                        <span className="inline-flex items-center gap-2.5">
                          <span
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold text-white shrink-0"
                            style={{ backgroundColor: p.avatarColor || '#2563EB' }}
                          >
                            {p.username.slice(0, 1).toUpperCase()}
                          </span>
                          <span>{p.username}</span>
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-300 tabular-nums">
                        {p.level}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-300 tabular-nums">
                        {p.gamesPlayed}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-amber-400 tabular-nums">
                        {p.streak}d
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-300 tabular-nums">
                        {p.totalScore.toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-semibold text-[#38BDF8] tabular-nums">
                        {p.xp.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : scores.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No match scores recorded for this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-[#0A1124] text-xs text-slate-400">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Rank</th>
                  <th className="px-6 py-3.5 font-medium">Player</th>
                  <th className="px-6 py-3.5 font-medium">Game</th>
                  <th className="px-6 py-3.5 font-medium text-right">Accuracy</th>
                  <th className="px-6 py-3.5 font-medium text-right">Time</th>
                  <th className="px-6 py-3.5 font-medium text-right">Score</th>
                  {user && <th className="px-6 py-3.5 font-medium text-right">Report</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {scores.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-[#15203E]/60 transition-colors">
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-white">{s.username}</td>
                    <td className="px-6 py-3.5 text-slate-300">
                      {s.gameTitle}
                      {s.isDaily && <span className="ml-2 text-xs text-[#A78BFA]">· Daily</span>}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-slate-300 tabular-nums">
                      {s.accuracy}%
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-slate-400 tabular-nums">
                      {(s.durationMs / 1000).toFixed(1)}s
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-[#38BDF8] tabular-nums">
                      {s.score.toLocaleString()}
                    </td>
                    {user && (
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setReportTarget(s)}
                          title="Flag score for moderation review"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-amber-300"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0F172E] p-6">
            <h2 className="font-display text-lg font-bold text-white">Report Match Score</h2>
            <p className="mt-1 text-xs text-slate-400">
              Flagging {reportTarget.username}’s score of {reportTarget.score.toLocaleString()} on{' '}
              {reportTarget.gameTitle}.
            </p>
            <form onSubmit={handleSubmitReport} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white"
                >
                  <option value="Suspicious score timing">Suspicious score timing</option>
                  <option value="Offensive username">Offensive username</option>
                  <option value="Scoring calculation bug">Scoring calculation bug</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Details</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe why this entry needs review..."
                  className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white placeholder-slate-500"
                />
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdSenseSlot slotLabel="Leaderboard Bottom Banner (728×90 Responsive)" format="leaderboard" />
    </div>
  );
}
