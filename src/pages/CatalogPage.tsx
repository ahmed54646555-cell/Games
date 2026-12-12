import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { GAME_CATEGORIES, type GameCategory } from '../shared/catalog.ts';
import { AdSenseSlot } from '../components/AdSenseSlot.tsx';
import { GameArtwork } from '../components/GameArtwork.tsx';
import type { AppRoute } from '../components/Navbar.tsx';

interface CatalogPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function CatalogPage({ onNavigate }: CatalogPageProps) {
  const { games } = useAuth();
  const [category, setCategory] = useState<'All' | GameCategory>('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'popular' | 'fastest'>('featured');

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = games.filter((g) => {
      if (!g.isPublished) return false;
      const catOk = category === 'All' || g.category === category;
      const textOk =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q);
      return catOk && textOk;
    });

    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.playCount - a.playCount);
    }
    if (sortBy === 'fastest') {
      return [...list].sort((a, b) => a.avgMinutes - b.avgMinutes);
    }
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [games, category, query, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          BrainArena Game Catalog
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-slate-300">
          Every game features keyboard and touch controls, synthesized audio feedback, and
          server-verified score submissions.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-8 flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#0F172E] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0A1124] p-1 border border-slate-800">
          {GAME_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or skill..."
              aria-label="Search catalog"
              className="w-full sm:w-64 rounded-lg border border-slate-800 bg-[#0A1124] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'popular' | 'fastest')}
            aria-label="Sort games"
            className="rounded-lg border border-slate-800 bg-[#0A1124] px-3 py-2 text-sm text-slate-200 focus:border-[#38BDF8] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="popular">Sort: Most Played</option>
            <option value="fastest">Sort: Shortest Duration</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {filteredGames.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-800 bg-[#0F172E] p-12 text-center">
          <p className="text-sm text-slate-300">No cognitive games match your current search.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
            className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Show All Games
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((game) => (
            <article key={game.slug} className="arena-card-interactive flex flex-col overflow-hidden rounded-xl">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A1124]">
                <GameArtwork
                  src={game.imageUrl}
                  alt={game.title}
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
                  <span className="tabular-nums">{game.engine === 'phaser' ? 'Phaser.js' : 'Interactive Grid'}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold text-white">{game.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300 flex-1">{game.rulesSummary}</p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
                  <div className="text-xs text-slate-400 tabular-nums">
                    Max {game.maxScoreCap.toLocaleString()} pts · +{game.baseXp} XP
                  </div>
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
                    <span>Play</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <AdSenseSlot slotLabel="Catalog Footer Banner (728×90 Responsive)" format="leaderboard" />
    </div>
  );
}
