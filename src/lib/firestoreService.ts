import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  ACHIEVEMENT_CATALOG,
  DEFAULT_SITE_SETTINGS,
  SEED_GAMES,
  type GameDefinition,
  type SiteSettings,
} from '../shared/catalog.ts';
import { calculateLevelFromXp, getTodayDateKey } from '../shared/scoring.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

export const ADMIN_BOOTSTRAP_EMAIL = 'ahmed54646555@gmail.com';

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  avatarColor: string;
  role: 'player' | 'moderator' | 'admin';
  xp: number;
  level: number;
  streak: number;
  bestStreak: number;
  lastPlayedDate?: string;
  gamesPlayed: number;
  totalScore: number;
  isBanned: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface PublicProfile {
  uid: string;
  username: string;
  displayName: string;
  avatarColor: string;
  xp: number;
  level: number;
  streak: number;
  gamesPlayed: number;
  totalScore: number;
}

export interface ScoreRecord {
  id: string;
  uid: string;
  username: string;
  gameSlug: string;
  gameTitle: string;
  category: string;
  score: number;
  accuracy: number;
  durationMs: number;
  xpEarned: number;
  difficulty: string;
  isDaily: boolean;
  sessionToken: string;
  createdAtMs: number;
}

export interface DailyChallengeDoc {
  dateKey: string;
  title: string;
  gameSlug: string;
  seed: string;
  targetScore: number;
  bonusXp: number;
  description: string;
  isActive: boolean;
}

export interface UnlockedAchievement {
  id: string;
  uid: string;
  achievementKey: string;
  title: string;
  description: string;
  xpReward: number;
  unlockedAtMs: number;
}

export interface ReportRecord {
  id: string;
  reporterUid: string;
  targetType: 'score' | 'profile' | 'bug';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAtMs: number;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAtMs: number;
}

const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#0EA5E9', '#4F46E5', '#0284C7', '#6D28D9'];

function pickAvatarColor(uid: string): string {
  let sum = 0;
  for (let i = 0; i < uid.length; i++) sum += uid.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function sanitizeUsername(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\- ]/g, '').trim();
  return (cleaned.length >= 2 ? cleaned : 'ArenaPlayer').slice(0, 24);
}

function timestampToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const publicRef = doc(db, 'publicProfiles', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const baseName = user.displayName || (user.email ? user.email.split('@')[0] : 'Player');
    const username = sanitizeUsername(baseName);
    const displayName = (user.displayName || username).slice(0, 64);
    const avatarColor = pickAvatarColor(user.uid);
    const role: 'player' | 'admin' =
      user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified ? 'admin' : 'player';

    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: user.uid,
      email: user.email || '',
      username,
      displayName,
      avatarColor,
      role,
      xp: 0,
      level: 1,
      streak: 0,
      bestStreak: 0,
      gamesPlayed: 0,
      totalScore: 0,
      isBanned: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(publicRef, {
      uid: user.uid,
      username,
      displayName,
      avatarColor,
      xp: 0,
      level: 1,
      streak: 0,
      gamesPlayed: 0,
      totalScore: 0,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      uid: user.uid,
      email: user.email || '',
      username,
      displayName,
      avatarColor,
      role,
      xp: 0,
      level: 1,
      streak: 0,
      bestStreak: 0,
      gamesPlayed: 0,
      totalScore: 0,
      isBanned: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateOwnProfile(
  uid: string,
  updates: { username: string; displayName: string; avatarColor: string },
): Promise<void> {
  const username = sanitizeUsername(updates.username);
  const displayName = updates.displayName.trim().slice(0, 64) || username;
  const avatarColor = updates.avatarColor.slice(0, 16) || '#2563EB';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      username,
      displayName,
      avatarColor,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'publicProfiles', uid), {
      username,
      displayName,
      avatarColor,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function recordVerifiedScoreAndProgress(params: {
  profile: UserProfile;
  game: GameDefinition;
  score: number;
  accuracy: number;
  durationMs: number;
  xpEarned: number;
  isDaily: boolean;
  sessionToken: string;
  extraContext?: { moves?: number; wordsFound?: number };
}): Promise<{
  updatedProfile: UserProfile;
  newlyUnlocked: UnlockedAchievement[];
}> {
  const { profile, game, score, accuracy, durationMs, xpEarned, isDaily, sessionToken, extraContext } = params;
  const scoreId = `${profile.uid}_${Date.now()}`;
  const today = getTodayDateKey();

  // Compute streak progression
  let nextStreak = profile.streak;
  if (!profile.lastPlayedDate) {
    nextStreak = 1;
  } else if (profile.lastPlayedDate !== today) {
    const lastMs = new Date(`${profile.lastPlayedDate}T00:00:00Z`).getTime();
    const todayMs = new Date(`${today}T00:00:00Z`).getTime();
    const diffDays = Math.round((todayMs - lastMs) / 86_400_000);
    nextStreak = diffDays === 1 ? profile.streak + 1 : 1;
  }
  const nextBestStreak = Math.max(profile.bestStreak, nextStreak);

  // Check unlocked achievements
  let existingKeys = new Set<string>();
  try {
    const achSnap = await getDocs(
      query(collection(db, 'userAchievements'), where('uid', '==', profile.uid), limit(50)),
    );
    existingKeys = new Set(achSnap.docs.map((d) => String(d.data().achievementKey)));
  } catch {
    existingKeys = new Set();
  }

  const candidateKeys: string[] = ['first_match'];
  if (isDaily || game.slug === 'daily-challenge') candidateKeys.push('daily_contender');
  if (game.slug === 'memory-match' && accuracy >= 85) candidateKeys.push('memory_flawless');
  if (game.slug === 'math-challenge' && score >= 2000) candidateKeys.push('math_velocity');
  if (game.slug === 'number-puzzle' && (extraContext?.moves ?? 999) < 90) candidateKeys.push('puzzle_architect');
  if (game.slug === 'word-challenge' && (extraContext?.wordsFound ?? 0) >= 8) candidateKeys.push('word_savant');
  if (nextStreak >= 3) candidateKeys.push('streak_3');

  const tentativeXp = profile.xp + xpEarned;
  if (tentativeXp >= 1000) candidateKeys.push('xp_1000');

  const newlyUnlocked: UnlockedAchievement[] = [];
  let bonusAchievementXp = 0;
  for (const key of candidateKeys) {
    if (!existingKeys.has(key)) {
      const def = ACHIEVEMENT_CATALOG.find((a) => a.key === key);
      if (def) {
        bonusAchievementXp += def.xpReward;
        newlyUnlocked.push({
          id: `${profile.uid}_${def.key}`,
          uid: profile.uid,
          achievementKey: def.key,
          title: def.title,
          description: def.description,
          xpReward: def.xpReward,
          unlockedAtMs: Date.now(),
        });
      }
    }
  }

  const nextXp = profile.xp + xpEarned + bonusAchievementXp;
  const { level: nextLevel } = calculateLevelFromXp(nextXp);
  const nextGamesPlayed = profile.gamesPlayed + 1;
  const nextTotalScore = profile.totalScore + score;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'scores', scoreId), {
      uid: profile.uid,
      username: profile.username,
      gameSlug: game.slug,
      gameTitle: game.title,
      category: game.category,
      score,
      accuracy,
      durationMs,
      xpEarned,
      difficulty: game.difficulty,
      isDaily,
      sessionToken,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', profile.uid), {
      xp: nextXp,
      level: nextLevel,
      streak: nextStreak,
      bestStreak: nextBestStreak,
      lastPlayedDate: today,
      gamesPlayed: nextGamesPlayed,
      totalScore: nextTotalScore,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'publicProfiles', profile.uid), {
      uid: profile.uid,
      username: profile.username,
      displayName: profile.displayName,
      avatarColor: profile.avatarColor,
      xp: nextXp,
      level: nextLevel,
      streak: nextStreak,
      gamesPlayed: nextGamesPlayed,
      totalScore: nextTotalScore,
      updatedAt: serverTimestamp(),
    });

    for (const ach of newlyUnlocked) {
      batch.set(doc(db, 'userAchievements', ach.id), {
        uid: profile.uid,
        achievementKey: ach.achievementKey,
        title: ach.title,
        description: ach.description,
        xpReward: ach.xpReward,
        unlockedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      updatedProfile: {
        ...profile,
        xp: nextXp,
        level: nextLevel,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        lastPlayedDate: today,
        gamesPlayed: nextGamesPlayed,
        totalScore: nextTotalScore,
      },
      newlyUnlocked,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `scores/${scoreId}`);
  }
}

export async function fetchPublicLeaderboard(maxRows = 25): Promise<PublicProfile[]> {
  try {
    const q = query(collection(db, 'publicProfiles'), orderBy('xp', 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PublicProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export async function fetchTopScores(gameSlug?: string, maxRows = 30): Promise<ScoreRecord[]> {
  try {
    const q = gameSlug
      ? query(collection(db, 'scores'), where('gameSlug', '==', gameSlug), orderBy('score', 'desc'), limit(maxRows))
      : query(collection(db, 'scores'), orderBy('score', 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        uid: String(raw.uid),
        username: String(raw.username),
        gameSlug: String(raw.gameSlug),
        gameTitle: String(raw.gameTitle),
        category: String(raw.category),
        score: Number(raw.score),
        accuracy: Number(raw.accuracy),
        durationMs: Number(raw.durationMs),
        xpEarned: Number(raw.xpEarned),
        difficulty: String(raw.difficulty),
        isDaily: Boolean(raw.isDaily),
        sessionToken: String(raw.sessionToken),
        createdAtMs: timestampToMs(raw.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'scores');
  }
}

export async function fetchUserScores(uid: string, maxRows = 30): Promise<ScoreRecord[]> {
  try {
    const q = query(
      collection(db, 'scores'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        uid: String(raw.uid),
        username: String(raw.username),
        gameSlug: String(raw.gameSlug),
        gameTitle: String(raw.gameTitle),
        category: String(raw.category),
        score: Number(raw.score),
        accuracy: Number(raw.accuracy),
        durationMs: Number(raw.durationMs),
        xpEarned: Number(raw.xpEarned),
        difficulty: String(raw.difficulty),
        isDaily: Boolean(raw.isDaily),
        sessionToken: String(raw.sessionToken),
        createdAtMs: timestampToMs(raw.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'scores');
  }
}

export async function fetchUserAchievements(uid: string): Promise<UnlockedAchievement[]> {
  try {
    const q = query(collection(db, 'userAchievements'), where('uid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        uid: String(raw.uid),
        achievementKey: String(raw.achievementKey),
        title: String(raw.title),
        description: String(raw.description),
        xpReward: Number(raw.xpReward),
        unlockedAtMs: timestampToMs(raw.unlockedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'userAchievements');
  }
}

export async function fetchCatalogGames(): Promise<GameDefinition[]> {
  try {
    const snap = await getDocs(query(collection(db, 'games'), limit(25)));
    if (snap.empty) return SEED_GAMES;
    const remoteMap = new Map<string, Partial<GameDefinition>>();
    snap.docs.forEach((d) => {
      remoteMap.set(d.id, d.data() as Partial<GameDefinition>);
    });
    return SEED_GAMES.map((seed) => {
      const override = remoteMap.get(seed.slug);
      return override ? { ...seed, ...override } : seed;
    });
  } catch {
    return SEED_GAMES;
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'global'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchTodayChallenge(): Promise<DailyChallengeDoc> {
  const dateKey = getTodayDateKey();
  const fallback: DailyChallengeDoc = {
    dateKey,
    title: 'Neural Sequence Gauntlet',
    gameSlug: 'daily-challenge',
    seed: `daily-${dateKey}-daily-challenge`,
    targetScore: 2200,
    bonusXp: DEFAULT_SITE_SETTINGS.dailyChallengeBonusXp,
    description: 'Complete 8 escalating Phaser neural grid waves using today’s global deterministic seed.',
    isActive: true,
  };
  try {
    const snap = await getDoc(doc(db, 'dailyChallenges', dateKey));
    if (!snap.exists()) return fallback;
    return { ...fallback, ...(snap.data() as Partial<DailyChallengeDoc>) };
  } catch {
    return fallback;
  }
}

export async function submitModerationReport(params: {
  reporterUid: string;
  targetType: 'score' | 'profile' | 'bug';
  targetId: string;
  reason: string;
  details: string;
}): Promise<void> {
  const reportId = `rep_${Date.now()}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      reporterUid: params.reporterUid,
      targetType: params.targetType,
      targetId: params.targetId.slice(0, 128),
      reason: params.reason.slice(0, 100),
      details: params.details.slice(0, 600),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
  }
}

// --- Admin Management Operations ---
export async function adminSeedCatalogAndSettings(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const game of SEED_GAMES) {
      batch.set(doc(db, 'games', game.slug), {
        slug: game.slug,
        title: game.title,
        category: game.category,
        difficulty: game.difficulty,
        description: game.description,
        rulesSummary: game.rulesSummary,
        avgMinutes: game.avgMinutes,
        maxScoreCap: game.maxScoreCap,
        baseXp: game.baseXp,
        engine: game.engine,
        isPublished: game.isPublished,
        isFeatured: game.isFeatured,
        playCount: game.playCount,
        updatedAt: serverTimestamp(),
      });
    }
    const today = getTodayDateKey();
    batch.set(doc(db, 'dailyChallenges', today), {
      dateKey: today,
      title: 'Neural Sequence Gauntlet',
      gameSlug: 'daily-challenge',
      seed: `daily-${today}-daily-challenge`,
      targetScore: 2200,
      bonusXp: DEFAULT_SITE_SETTINGS.dailyChallengeBonusXp,
      description: 'Complete 8 escalating Phaser neural grid waves using today’s global deterministic seed.',
      isActive: true,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'siteSettings', 'global'), {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'games');
  }
}

export async function adminUpdateGame(game: GameDefinition): Promise<void> {
  try {
    await setDoc(doc(db, 'games', game.slug), {
      slug: game.slug,
      title: game.title,
      category: game.category,
      difficulty: game.difficulty,
      description: game.description,
      rulesSummary: game.rulesSummary,
      avgMinutes: game.avgMinutes,
      maxScoreCap: game.maxScoreCap,
      baseXp: game.baseXp,
      engine: game.engine,
      isPublished: game.isPublished,
      isFeatured: game.isFeatured,
      playCount: game.playCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `games/${game.slug}`);
  }
}

export async function adminListUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(50)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function adminUpdateUserRoleOrBan(
  uid: string,
  patch: { role?: 'player' | 'moderator' | 'admin'; isBanned?: boolean },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function adminSaveDailyChallenge(challenge: DailyChallengeDoc): Promise<void> {
  try {
    await setDoc(doc(db, 'dailyChallenges', challenge.dateKey), {
      ...challenge,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `dailyChallenges/${challenge.dateKey}`);
  }
}

export async function adminListReports(): Promise<ReportRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(50)));
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        reporterUid: String(raw.reporterUid),
        targetType: raw.targetType as 'score' | 'profile' | 'bug',
        targetId: String(raw.targetId),
        reason: String(raw.reason),
        details: String(raw.details),
        status: raw.status as 'open' | 'resolved' | 'dismissed',
        createdAtMs: timestampToMs(raw.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function adminUpdateReportStatus(
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function adminDeleteScore(scoreId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'scores', scoreId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `scores/${scoreId}`);
  }
}

export async function adminSaveSiteSettings(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'siteSettings', 'global'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/global');
  }
}
