import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { GameArenaPage } from './pages/GameArenaPage.tsx';
import { LeaderboardPage } from './pages/LeaderboardPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { AboutPage, ContactPage, PrivacyPolicyPage, TermsPage } from './pages/StaticPages.tsx';

function parsePathToRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/games') return { page: 'games' };
  if (clean === '/daily') return { page: 'play', slug: 'daily-challenge', isDaily: true };
  if (clean.startsWith('/play/')) {
    const slug = clean.slice('/play/'.length);
    return { page: 'play', slug, isDaily: slug === 'daily-challenge' };
  }
  if (clean === '/leaderboard') return { page: 'leaderboard' };
  if (clean === '/dashboard') return { page: 'dashboard' };
  if (clean === '/profile') return { page: 'profile' };
  if (clean === '/admin') return { page: 'admin' };
  if (clean === '/about') return { page: 'about' };
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/privacy') return { page: 'privacy' };
  if (clean === '/terms') return { page: 'terms' };
  return { page: 'home' };
}

function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'games':
      return '/games';
    case 'play':
      return route.slug === 'daily-challenge' ? '/daily' : `/play/${route.slug}`;
    case 'leaderboard':
      return '/leaderboard';
    case 'dashboard':
      return '/dashboard';
    case 'profile':
      return '/profile';
    case 'admin':
      return '/admin';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'privacy':
      return '/privacy';
    case 'terms':
      return '/terms';
  }
}

function BrainArenaShell() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parsePathToRoute(window.location.pathname) : { page: 'home' },
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    if (typeof window !== 'undefined') {
      const nextPath = routeToPath(next);
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#060B18] text-slate-100">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onOpenAuthModal={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {route.page === 'home' && (
          <HomePage onNavigate={navigate} onOpenAuthModal={() => setAuthModalOpen(true)} />
        )}
        {route.page === 'games' && <CatalogPage onNavigate={navigate} />}
        {route.page === 'play' && (
          <GameArenaPage
            slug={route.slug}
            isDaily={route.isDaily}
            onNavigate={navigate}
            onOpenAuthModal={() => setAuthModalOpen(true)}
          />
        )}
        {route.page === 'leaderboard' && <LeaderboardPage />}
        {route.page === 'dashboard' && <DashboardPage onNavigate={navigate} />}
        {route.page === 'profile' && <ProfilePage onNavigate={navigate} />}
        {route.page === 'admin' && <AdminPage />}
        {route.page === 'about' && <AboutPage />}
        {route.page === 'contact' && <ContactPage />}
        {route.page === 'privacy' && <PrivacyPolicyPage />}
        {route.page === 'terms' && <TermsPage />}
      </main>

      <Footer onNavigate={navigate} />

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrainArenaShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
