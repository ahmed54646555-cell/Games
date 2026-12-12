import { useEffect, useState } from 'react';
import { Award, Flame, LogOut, Settings, ShieldAlert, Trophy, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  fetchUserAchievements,
  fetchUserScores,
  type ScoreRecord,
  type UnlockedAchievement,
} from '../lib/firestoreService.ts';
import { ACHIEVEMENT_CATALOG } from '../shared/catalog.ts';
import { calculateLevelFromXp } from '../shared/scoring.ts';
import type { AppRoute } from '../components/Navbar.tsx';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user, profile, isAdmin, logout } = useAuth();
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [unlocked, setUnlocked] = useState<UnlockedAchievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([fetchUserScores(user.uid, 20), fetchUserAchievements(user.uid)])
      .then(([sRows, aRows]) => {
        if (active) {
          setScores(sRows);
          setUnlocked(aRows);
        }
      })
      .catch(() => {
        if (active) {
          setScores([]);
          setUnlocked([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user || !profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Sign In Required</h1>
        <p className="text-sm text-slate-300">
          Sign in with your Google account to access your progression dashboard, match history, and
          unlocked achievements.
        </p>
      </div>
    );
  }

  const levelStats = calculateLevelFromXp(profile.xp);
  const unlockedMap = new Map(unlocked.map((a) => [a.achievementKey, a]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#0F172E] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-xl text-xl font-bold text-white shrink-0"
            style={{ backgroundColor: profile.avatarColor }}
          >
            {profile.username.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white">{profile.displayName}</h1>
              <span className="text-xs text-slate-400">@{profile.username}</span>
              {isAdmin && (
                <span className="text-xs font-semibold text-[#A78BFA]">· Admin</span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Level {levelStats.level} · {profile.xp.toLocaleString()} Total XP
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'profile' })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1124] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Edit Profile</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#7C3AED]/60 bg-[#7C3AED]/15 px-3.5 py-2 text-xs font-semibold text-[#A78BFA] hover:bg-[#7C3AED]/25"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Admin Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout().then(() => onNavigate({ page: 'home' }))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1124] px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="arena-card rounded-xl p-5">
          <p className="text-xs text-slate-400">Career XP & Level</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#38BDF8] tabular-nums">
            {profile.xp.toLocaleString()} XP
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div className="h-full bg-[#2563EB]" style={{ width: `${levelStats.progressPct}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
            Level {levelStats.level} · {levelStats.currentLevelXp}/{levelStats.nextLevelXp} to next
          </p>
        </div>

        <div className="arena-card rounded-xl p-5">
          <p className="text-xs text-slate-400">Active Daily Streak</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums flex items-center gap-2">
            <Flame className="h-5 w-5" />
            <span>{profile.streak} days</span>
          </p>
          <p className="mt-3 text-[11px] text-slate-400 tabular-nums">
            Personal best: {profile.bestStreak} days
          </p>
        </div>

        <div className="arena-card rounded-xl p-5">
          <p className="text-xs text-slate-400">Verified Matches</p>
          <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-emerald-400" />
            <span>{profile.gamesPlayed}</span>
          </p>
          <p className="mt-3 text-[11px] text-slate-400 tabular-nums">
            Cumulative score: {profile.totalScore.toLocaleString()}
          </p>
        </div>

        <div className="arena-card rounded-xl p-5">
          <p className="text-xs text-slate-400">Achievements</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#A78BFA] tabular-nums flex items-center gap-2">
            <Award className="h-5 w-5" />
            <span>
              {unlocked.length}/{ACHIEVEMENT_CATALOG.length}
            </span>
          </p>
          <p className="mt-3 text-[11px] text-slate-400">Milestones unlocked</p>
        </div>
      </div>

      {/* Achievements + Match History */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">Skill Achievements</h2>
          <div className="space-y-2.5">
            {ACHIEVEMENT_CATALOG.map((ach) => {
              const isUnlocked = unlockedMap.has(ach.key);
              return (
                <div
                  key={ach.key}
                  className={`rounded-xl border p-4 transition-colors ${
                    isUnlocked
                      ? 'border-[#38BDF8]/40 bg-[#131F3D]'
                      : 'border-slate-800/80 bg-[#0A1124] opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{ach.title}</h3>
                    <span className="font-mono text-xs text-[#A78BFA] tabular-nums">
                      +{ach.xpReward} XP
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{ach.description}</p>
                  <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                    {isUnlocked ? 'Unlocked' : `Locked · ${ach.category}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">Recent Game History</h2>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'games' })}
              className="text-xs font-semibold text-[#38BDF8] hover:underline"
            >
              Play New Match
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F172E]">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-400">Loading match history...</div>
            ) : scores.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <Trophy className="mx-auto h-7 w-7 text-slate-600" />
                <p className="text-sm text-slate-300">No verified matches played yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'games' })}
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                >
                  Launch First Game
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 bg-[#0A1124] text-xs text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Game</th>
                      <th className="px-4 py-3 font-medium text-right">Score</th>
                      <th className="px-4 py-3 font-medium text-right">Accuracy</th>
                      <th className="px-4 py-3 font-medium text-right">Time</th>
                      <th className="px-4 py-3 font-medium text-right">XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {scores.map((row) => (
                      <tr key={row.id} className="hover:bg-[#15203E]/50">
                        <td className="px-4 py-3 font-medium text-white">
                          {row.gameTitle}
                          {row.isDaily && <span className="ml-1.5 text-xs text-[#A78BFA]">· Daily</span>}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-white tabular-nums">
                          {row.score.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-300 tabular-nums">
                          {row.accuracy}%
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-400 tabular-nums">
                          {(row.durationMs / 1000).toFixed(1)}s
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[#38BDF8] tabular-nums">
                          +{row.xpEarned}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
