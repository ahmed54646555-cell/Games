import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export type AppRoute =
  | { page: 'home' }
  | { page: 'games' }
  | { page: 'play'; slug: string; isDaily?: boolean }
  | { page: 'leaderboard' }
  | { page: 'dashboard' }
  | { page: 'profile' }
  | { page: 'admin' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'privacy' }
  | { page: 'terms' };

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenAuthModal: () => void;
}

export function Navbar({ currentRoute, onNavigate, onOpenAuthModal }: NavbarProps) {
  const { user, profile, isAdmin, settings } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; route: AppRoute; active: boolean }[] = [
    { label: 'Arena', route: { page: 'home' }, active: currentRoute.page === 'home' },
    { label: 'Games', route: { page: 'games' }, active: currentRoute.page === 'games' || currentRoute.page === 'play' },
    {
      label: 'Daily',
      route: { page: 'play', slug: 'daily-challenge', isDaily: true },
      active: currentRoute.page === 'play' && currentRoute.slug === 'daily-challenge',
    },
    { label: 'Leaderboard', route: { page: 'leaderboard' }, active: currentRoute.page === 'leaderboard' },
    { label: 'About', route: { page: 'about' }, active: currentRoute.page === 'about' },
  ];

  const handleNav = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060B18]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark (single clean text lockup) */}
        <button
          type="button"
          onClick={() => handleNav({ page: 'home' })}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="2" width="24" height="24" rx="6" fill="#0F172E" stroke="#38BDF8" strokeWidth="1.5" />
            <path d="M14 6L21 10.5V17.5L14 22L7 17.5V10.5L14 6Z" stroke="#7C3AED" strokeWidth="1.6" />
            <circle cx="14" cy="14" r="2.75" fill="#38BDF8" />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-white group-hover:text-[#38BDF8] transition-colors">
            {settings.siteName}
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 py-1 ${
                item.active
                  ? 'border-[#38BDF8] text-white'
                  : 'border-transparent text-slate-300 hover:text-white hover:border-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleNav(isAdmin && currentRoute.page !== 'dashboard' ? { page: 'dashboard' } : { page: 'dashboard' })}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <span className="max-w-[120px] truncate">{profile?.username || 'Dashboard'}</span>
              <span className="font-mono text-xs text-blue-100 tabular-nums">
                L{profile?.level ?? 1}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="inline-flex items-center justify-center rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800/60"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#0A1124] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                item.active ? 'bg-[#15203E] text-white' : 'text-slate-300 hover:bg-slate-800/50'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user && (
            <>
              <button
                type="button"
                onClick={() => handleNav({ page: 'dashboard' })}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/50"
              >
                Player Dashboard
              </button>
              <button
                type="button"
                onClick={() => handleNav({ page: 'profile' })}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/50"
              >
                Profile Settings
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav({ page: 'admin' })}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#A78BFA] hover:bg-slate-800/50"
                >
                  Admin Console
                </button>
              )}
            </>
          )}
        </div>
      )}
    </header>
  );
}
