import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Award, Flame, Search, ShieldCheck, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchPublicLeaderboard, type PublicProfile } from '../lib/firestoreService.ts';
import {
  ACHIEVEMENT_CATALOG,
  GAME_CATEGORIES,
  HERO_STAGE_IMAGE,
  type GameCategory,
} from '../shared/catalog.ts';
import { AdSenseSlot } from '../components/AdSenseSlot.tsx';
import { GameArtwork } from '../components/GameArtwork.tsx';
import type { AppRoute } from '../components/Navbar.tsx';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenAuthModal: () => void;
}

export function HomePage({ onNavigate, onOpenAuthModal }: HomePageProps) {
  const { games, dailyChallenge, user, profile } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<'All' | GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [leaders, setLeaders] = useState<PublicProfile[]>([]);
  const [leadersLoading, setLeadersLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLeadersLoading(true);
    fetchPublicLeaderboard(6)
      .then((rows) => {
        if (active) setLeaders(rows);
      })
      .catch(() => {
        if (active) setLeaders([]);
      })
      .finally(() => {
        if (active) setLeadersLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const publishedGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      if (!g.isPublished) return false;
      const matchesCat = selectedCategory === 'All' || g.category === selectedCategory;
      const matchesQuery =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [games, selectedCategory, searchQuery]);

  const dailyGame = games.find((g) => g.slug === dailyChallenge.gameSlug) || games[4];

  return (
    <div className="arena-grid-bg">
      {/* 1. Hero Section — Balanced 2-Column Split */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-[#38BDF8]">
              Browser Mind-Sports · Server-Verified Scoring
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.08] text-white text-balance">
              Precision cognitive games built for competitive play.
            </h1>
            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-300">
              Train memory recall, rapid arithmetic, spatial matrix logic, and vocabulary across five
              original browser games. Every ranked match is validated on the server before awarding XP
              and leaderboard rank.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'play', slug: 'daily-challenge', isDaily: true })}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Play Daily Challenge</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'games' })}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0F172E] px-5 py-3 text-sm font-semibold text-slate-200 hover:border-[#38BDF8]/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Browse All Games
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172E]">
              <GameArtwork
                src={HERO_STAGE_IMAGE}
                alt="BrainArena competitive cognitive tournament stage"
                className="h-64 w-full object-cover sm:h-80 lg:h-full"
              />
            </div>
          </div>
        </div>

        {/* 4-Column Platform Proof Strip */}
        <div className="mt-10 grid grid-cols-2 gap-4 border-y border-slate-800/80 py-6 lg:grid-cols-4">
          <div className="space-y-1">
            <p className="font-mono text-2xl font-semibold text-white tabular-nums">5</p>
            <p className="text-xs text-slate-400">Original Playable Disciplines</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-2xl font-semibold text-[#38BDF8] tabular-nums">100%</p>
            <p className="text-xs text-slate-400">Server-Verified Match Sessions</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-2xl font-semibold text-[#A78BFA] tabular-nums">24h</p>
            <p className="text-xs text-slate-400">Global Seeded Daily Gauntlet</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-2xl font-semibold text-white tabular-nums">
              {ACHIEVEMENT_CATALOG.length}
            </p>
            <p className="text-xs text-slate-400">Unlockable Skill Milestones</p>
          </div>
        </div>
      </section>

      {/* 2. Featured Game Catalog with Search & Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Cognitive Game Catalog
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Select a discipline to launch immediately in the browser or compete for ranked XP.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search games..."
                aria-label="Search games"
                className="w-full sm:w-56 rounded-lg border border-slate-800 bg-[#0F172E] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0A1124] p-1">
              {GAME_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === category
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>

        {publishedGames.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-800 bg-[#0F172E] p-10 text-center">
            <p className="text-sm text-slate-300">No games match your current search or category filter.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {publishedGames.map((game) => (
              <article
                key={game.slug}
                className="arena-card-interactive flex flex-col overflow-hidden rounded-xl"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A1124]">
                  <GameArtwork
                    src={game.imageUrl}
                    alt={`${game.title} visual preview`}
                    slug={game.slug}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-[#38BDF8]">{game.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{game.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">~{game.avgMinutes} min</span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-semibold text-white">
                    {game.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-300">
                    {game.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      +{game.baseXp} base XP
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          page: 'play',
                          slug: game.slug,
                          isDaily: game.slug === 'daily-challenge',
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Play Now</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Policy-Compliant Separated AdSense Placement */}
      <AdSenseSlot slotLabel="Homepage Mid-Section Leaderboard (728×90 Responsive)" format="leaderboard" />

      {/* 3. Daily Challenge Spotlight */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172E]">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-5 bg-[#0A1124]">
              <GameArtwork
                src={dailyGame?.imageUrl || ''}
                alt="Daily Challenge Phaser.js neural tournament obelisk"
                slug="daily-challenge"
                className="h-64 w-full object-cover lg:h-full"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-10 space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-[#A78BFA]">Daily Seeded Event</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{dailyChallenge.dateKey}</span>
                <span aria-hidden="true">·</span>
                <span>Phaser.js Arcade Engine</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                {dailyChallenge.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                {dailyChallenge.description}
              </p>
              <div className="grid grid-cols-3 gap-4 border-y border-slate-800/80 py-4">
                <div>
                  <p className="text-xs text-slate-400">Target Score</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                    {dailyChallenge.targetScore.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Bonus Reward</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#A78BFA] tabular-nums">
                    +{dailyChallenge.bonusXp} XP
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Seed Mode</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#38BDF8]">Global</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'play', slug: 'daily-challenge', isDaily: true })}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Enter Today’s Gauntlet</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="text-sm font-medium text-slate-300 hover:text-white underline-offset-4 hover:underline"
                  >
                    Sign in to save daily streak
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Progression & Global Leaderboard Preview */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Progression & Fair Play Overview */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                XP, Levels & Verified Rankings
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Every completed round earns XP scaled by accuracy and completion speed. Maintain a
                daily streak to unlock milestone badges and climb the global BrainArena standings.
              </p>
            </div>

            <div className="space-y-4 border-t border-slate-800/80 pt-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 text-[#38BDF8] shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Server-Authoritative Scoring</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Sessions open with cryptographic server tokens and deterministic seeds. Client-side
                    scores are never trusted blindly.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Flame className="mt-0.5 h-5 w-5 text-amber-400 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Daily Streaks & Level Curve</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Play at least one verified round per day to grow your streak and level up your
                    player card.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Award className="mt-0.5 h-5 w-5 text-[#A78BFA] shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Skill Achievements</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Unlock discipline milestones such as Photographic Recall, Mental Velocity, and
                    Matrix Architect.
                  </p>
                </div>
              </div>
            </div>

            {user && profile ? (
              <div className="rounded-xl border border-slate-800 bg-[#0F172E] p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Your Active Standing</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {profile.username} · Level {profile.level}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'dashboard' })}
                  className="rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Open Dashboard
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0F172E] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#38BDF8]/60 transition-colors"
              >
                Create Free Player Profile
              </button>
            )}
          </div>

          {/* Right: Live Global Leaderboard Table */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-800 bg-[#0F172E] overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#38BDF8]" />
                  <h3 className="font-display text-base font-semibold text-white">
                    Top Global Contenders
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'leaderboard' })}
                  className="text-xs font-medium text-[#38BDF8] hover:underline"
                >
                  Full Leaderboard
                </button>
              </div>

              {leadersLoading ? (
                <div className="divide-y divide-slate-800/70">
                  {[1, 2, 3, 4].map((row) => (
                    <div key={row} className="flex items-center justify-between px-5 py-3.5">
                      <div className="h-4 w-36 rounded bg-slate-800/80 animate-pulse" />
                      <div className="h-4 w-20 rounded bg-slate-800/80 animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : leaders.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm text-slate-300">
                    No ranked players have recorded a verified match yet.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Sign in and complete any game to claim the #1 Arena spot.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 bg-[#0A1124] text-xs text-slate-400">
                      <tr>
                        <th className="px-5 py-3 font-medium">Rank</th>
                        <th className="px-5 py-3 font-medium">Player</th>
                        <th className="px-5 py-3 font-medium text-right">Level</th>
                        <th className="px-5 py-3 font-medium text-right">Streak</th>
                        <th className="px-5 py-3 font-medium text-right">Career XP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {leaders.map((row, idx) => (
                        <tr key={row.uid} className="hover:bg-[#15203E]/60 transition-colors">
                          <td className="px-5 py-3 font-mono text-xs text-slate-400 tabular-nums">
                            #{idx + 1}
                          </td>
                          <td className="px-5 py-3 font-medium text-white">
                            <span className="inline-flex items-center gap-2.5">
                              <span
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white shrink-0"
                                style={{ backgroundColor: row.avatarColor || '#2563EB' }}
                              >
                                {row.username.slice(0, 1).toUpperCase()}
                              </span>
                              <span className="truncate max-w-[160px]">{row.username}</span>
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-slate-300 tabular-nums">
                            {row.level}
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-amber-400 tabular-nums">
                            {row.streak}d
                          </td>
                          <td className="px-5 py-3 text-right font-mono font-semibold text-[#38BDF8] tabular-nums">
                            {row.xp.toLocaleString()}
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
      </section>
    </div>
  );
}
