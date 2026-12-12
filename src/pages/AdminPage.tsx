import { useEffect, useState } from 'react';
import { Check, Database, ShieldAlert, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  adminDeleteScore,
  adminListReports,
  adminListUsers,
  adminSaveDailyChallenge,
  adminSaveSiteSettings,
  adminSeedCatalogAndSettings,
  adminUpdateGame,
  adminUpdateReportStatus,
  adminUpdateUserRoleOrBan,
  type DailyChallengeDoc,
  type ReportRecord,
  type UserProfile,
} from '../lib/firestoreService.ts';
import type { GameDefinition, SiteSettings } from '../shared/catalog.ts';

type AdminTab = 'overview' | 'games' | 'users' | 'daily' | 'settings';

export function AdminPage() {
  const { isAdmin, games, settings, dailyChallenge, refreshPlatformData } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [dailyDraft, setDailyDraft] = useState<DailyChallengeDoc>(dailyChallenge);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDailyDraft(dailyChallenge);
  }, [dailyChallenge]);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadAdminData = async () => {
    try {
      const [uRows, rRows] = await Promise.all([adminListUsers(), adminListReports()]);
      setUsersList(uRows);
      setReports(rRows);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to load admin records.');
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-3">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-400" />
        <h1 className="font-display text-2xl font-bold text-white">Administrator Access Only</h1>
        <p className="text-sm text-slate-300">
          Your current account does not hold administrator privileges for BrainArena.
        </p>
      </div>
    );
  }

  const runAction = async (fn: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      await refreshPlatformData();
      await loadAdminData();
      setNotice(successMessage);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const toggleGameField = (game: GameDefinition, field: 'isPublished' | 'isFeatured') => {
    void runAction(
      () => adminUpdateGame({ ...game, [field]: !game[field] }),
      `Updated ${game.title}.`,
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage games, users, daily seeded challenges, moderation reports, and platform settings.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void runAction(
              () => adminSeedCatalogAndSettings(),
              'Synced default games, daily challenge, and site settings to Firestore.',
            )
          }
          className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Database className="h-4 w-4" />
          <span>Sync Catalog to Firestore</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#38BDF8]/40 bg-[#0F172E] px-4 py-3 text-sm text-slate-100">
          {notice}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-[#0A1124] p-1">
        {(
          [
            ['overview', 'Reports & Overview'],
            ['games', 'Game Management'],
            ['users', 'User Management'],
            ['daily', 'Challenge Management'],
            ['settings', 'Site Settings'],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === key ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="arena-card rounded-xl p-5">
              <p className="text-xs text-slate-400">Published Games</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {games.filter((g) => g.isPublished).length}/{games.length}
              </p>
            </div>
            <div className="arena-card rounded-xl p-5">
              <p className="text-xs text-slate-400">Registered Players</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#38BDF8] tabular-nums">
                {usersList.length}
              </p>
            </div>
            <div className="arena-card rounded-xl p-5">
              <p className="text-xs text-slate-400">Open Reports</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums">
                {reports.filter((r) => r.status === 'open').length}
              </p>
            </div>
            <div className="arena-card rounded-xl p-5">
              <p className="text-xs text-slate-400">AdSense Slots</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-200">
                {settings.adsEnabled ? 'Enabled' : 'Disabled'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0F172E] overflow-hidden">
            <div className="border-b border-slate-800 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-white">
                Moderation Reports Queue
              </h2>
            </div>
            {reports.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-400">
                No moderation reports submitted yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white">
                        {rep.reason}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ({rep.targetType} · {rep.targetId} · {rep.status})
                        </span>
                      </p>
                      <p className="text-xs text-slate-300">{rep.details}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {rep.targetType === 'score' && rep.status === 'open' && (
                        <button
                          type="button"
                          onClick={() =>
                            void runAction(async () => {
                              await adminDeleteScore(rep.targetId);
                              await adminUpdateReportStatus(rep.id, 'resolved');
                            }, 'Removed flagged score and resolved report.')
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-red-900/50 border border-red-500/40 px-2.5 py-1.5 text-xs text-red-200 hover:bg-red-900/70"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete Score</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(
                            () => adminUpdateReportStatus(rep.id, 'resolved'),
                            'Report marked resolved.',
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-emerald-300 hover:bg-slate-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Resolve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(
                            () => adminUpdateReportStatus(rep.id, 'dismissed'),
                            'Report dismissed.',
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Dismiss</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'games' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F172E] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#0A1124] text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Game</th>
                <th className="px-5 py-3.5 font-medium">Category</th>
                <th className="px-5 py-3.5 font-medium text-right">Base XP</th>
                <th className="px-5 py-3.5 font-medium text-right">Score Cap</th>
                <th className="px-5 py-3.5 font-medium text-right">Published</th>
                <th className="px-5 py-3.5 font-medium text-right">Featured</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {games.map((g) => (
                <tr key={g.slug}>
                  <td className="px-5 py-3.5 font-medium text-white">{g.title}</td>
                  <td className="px-5 py-3.5 text-slate-300">{g.category}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-[#38BDF8] tabular-nums">
                    {g.baseXp}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-300 tabular-nums">
                    {g.maxScoreCap.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleGameField(g, 'isPublished')}
                      className={`rounded-md px-3 py-1 text-xs font-medium ${
                        g.isPublished
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {g.isPublished ? 'Published' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleGameField(g, 'isFeatured')}
                      className={`rounded-md px-3 py-1 text-xs font-medium ${
                        g.isFeatured
                          ? 'bg-[#2563EB]/20 text-[#38BDF8] border border-[#38BDF8]/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {g.isFeatured ? 'Featured' : 'Standard'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F172E] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#0A1124] text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Player</th>
                <th className="px-5 py-3.5 font-medium">Email</th>
                <th className="px-5 py-3.5 font-medium text-right">XP</th>
                <th className="px-5 py-3.5 font-medium">Role</th>
                <th className="px-5 py-3.5 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {usersList.map((u) => (
                <tr key={u.uid}>
                  <td className="px-5 py-3.5 font-medium text-white">{u.username}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{u.email}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-[#38BDF8] tabular-nums">
                    {u.xp.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <select
                      value={u.role}
                      onChange={(e) =>
                        void runAction(
                          () =>
                            adminUpdateUserRoleOrBan(u.uid, {
                              role: e.target.value as 'player' | 'moderator' | 'admin',
                            }),
                          `Updated role for ${u.username}.`,
                        )
                      }
                      className="rounded-md border border-slate-700 bg-[#0A1124] px-2.5 py-1 text-xs text-white"
                    >
                      <option value="player">player</option>
                      <option value="moderator">moderator</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () => adminUpdateUserRoleOrBan(u.uid, { isBanned: !u.isBanned }),
                          `${u.isBanned ? 'Unbanned' : 'Banned'} ${u.username}.`,
                        )
                      }
                      className={`rounded-md px-3 py-1 text-xs font-medium ${
                        u.isBanned
                          ? 'bg-red-950/60 text-red-300 border border-red-500/40'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {u.isBanned ? 'Banned' : 'Active'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'daily' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAction(() => adminSaveDailyChallenge(dailyDraft), 'Saved Daily Challenge.');
          }}
          className="arena-card max-w-2xl rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-white">
            Schedule Daily Challenge ({dailyDraft.dateKey})
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Challenge Title</label>
            <input
              type="text"
              required
              value={dailyDraft.title}
              onChange={(e) => setDailyDraft({ ...dailyDraft, title: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target Score</label>
              <input
                type="number"
                min={100}
                max={10000}
                value={dailyDraft.targetScore}
                onChange={(e) =>
                  setDailyDraft({ ...dailyDraft, targetScore: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Bonus XP</label>
              <input
                type="number"
                min={10}
                max={2000}
                value={dailyDraft.bonusXp}
                onChange={(e) => setDailyDraft({ ...dailyDraft, bonusXp: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
            <textarea
              rows={3}
              value={dailyDraft.description}
              onChange={(e) => setDailyDraft({ ...dailyDraft, description: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Save Daily Challenge
          </button>
        </form>
      )}

      {tab === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAction(() => adminSaveSiteSettings(settingsDraft), 'Saved platform settings.');
          }}
          className="arena-card max-w-2xl rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-white">Platform Settings</h2>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Platform Name</label>
            <input
              type="text"
              required
              value={settingsDraft.siteName}
              onChange={(e) => setSettingsDraft({ ...settingsDraft, siteName: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Tagline</label>
            <input
              type="text"
              required
              value={settingsDraft.tagline}
              onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#0A1124] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="space-y-2.5 pt-2">
            <label className="flex items-center gap-3 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={settingsDraft.adsEnabled}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, adsEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#2563EB]"
              />
              <span>Show policy-compliant AdSense placeholder slots</span>
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={settingsDraft.maintenanceMode}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, maintenanceMode: e.target.checked })
                }
                className="h-4 w-4 accent-[#2563EB]"
              />
              <span>Maintenance mode (pause new game sessions)</span>
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Save Settings
          </button>
        </form>
      )}
    </div>
  );
}
