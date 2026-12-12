import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase.ts';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  ensureUserProfile,
  fetchCatalogGames,
  fetchSiteSettings,
  fetchTodayChallenge,
  type DailyChallengeDoc,
  type UserProfile,
} from '../lib/firestoreService.ts';
import { DEFAULT_SITE_SETTINGS, SEED_GAMES, type GameDefinition, type SiteSettings } from '../shared/catalog.ts';
import { getTodayDateKey } from '../shared/scoring.ts';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  games: GameDefinition[];
  settings: SiteSettings;
  dailyChallenge: DailyChallengeDoc;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshPlatformData: () => Promise<void>;
  setProfileState: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [games, setGames] = useState<GameDefinition[]>(SEED_GAMES);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [dailyChallenge, setDailyChallenge] = useState<DailyChallengeDoc>({
    dateKey: getTodayDateKey(),
    title: 'Neural Sequence Gauntlet',
    gameSlug: 'daily-challenge',
    seed: `daily-${getTodayDateKey()}-daily-challenge`,
    targetScore: 2200,
    bonusXp: DEFAULT_SITE_SETTINGS.dailyChallengeBonusXp,
    description: 'Complete 8 escalating Phaser neural grid waves using today’s global deterministic seed.',
    isActive: true,
  });

  const refreshPlatformData = useCallback(async () => {
    const [loadedGames, loadedSettings, loadedDaily] = await Promise.all([
      fetchCatalogGames(),
      fetchSiteSettings(),
      fetchTodayChallenge(),
    ]);
    setGames(loadedGames);
    setSettings(loadedSettings);
    setDailyChallenge(loadedDaily);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      return;
    }
    try {
      const p = await ensureUserProfile(auth.currentUser);
      setProfile(p);
    } catch (err) {
      console.error('Failed to sync user profile:', err);
    }
  }, []);

  useEffect(() => {
    void refreshPlatformData();
  }, [refreshPlatformData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        try {
          const synced = await ensureUserProfile(nextUser);
          setProfile(synced);
        } catch (err) {
          console.error('Profile sync error:', err);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setProfile(null);
  }, []);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (profile?.role === 'admin' || user.email === ADMIN_BOOTSTRAP_EMAIL),
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        games,
        settings,
        dailyChallenge,
        authError,
        loginWithGoogle,
        logout,
        refreshProfile,
        refreshPlatformData,
        setProfileState: setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
