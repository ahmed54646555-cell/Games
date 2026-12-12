import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from './Navbar.tsx';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { settings, isAdmin, user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-800/80 bg-[#050914] mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              {settings.siteName}
            </span>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              {settings.tagline}. Original cognitive mind-sports built for responsive browser play with
              server-verified session scoring and daily global seeds.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-200">Platform</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'games' })} className="hover:text-white transition-colors">
                  Game Catalog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'play', slug: 'daily-challenge', isDaily: true })}
                  className="hover:text-white transition-colors"
                >
                  Daily Challenge
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'leaderboard' })} className="hover:text-white transition-colors">
                  Global Leaderboard
                </button>
              </li>
              {user && (
                <li>
                  <button type="button" onClick={() => onNavigate({ page: 'dashboard' })} className="hover:text-white transition-colors">
                    Player Dashboard
                  </button>
                </li>
              )}
              {isAdmin && (
                <li>
                  <button type="button" onClick={() => onNavigate({ page: 'admin' })} className="hover:text-[#A78BFA] text-[#A78BFA]/90 transition-colors">
                    Admin Console
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-200">Information</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'about' })} className="hover:text-white transition-colors">
                  About BrainArena
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'contact' })} className="hover:text-white transition-colors">
                  Contact Support
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'privacy' })} className="hover:text-white transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'terms' })} className="hover:text-white transition-colors">
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {year} {settings.siteName}. All original game mechanics and content.</p>
          <p>Server-verified competitive scoring · Accessible keyboard & touch controls</p>
        </div>
      </div>
    </footer>
  );
}
