import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { DEFAULT_SITE_SETTINGS, SEED_GAMES, type GameSlug } from './src/shared/catalog.ts';
import {
  computeServerScore,
  createSolvableBoard,
  generateMathRounds,
  generateWordPuzzle,
  getTodayDateKey,
  type SessionSubmissionPayload,
} from './src/shared/scoring.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_SECRET = process.env.SESSION_HMAC_SECRET || crypto.randomBytes(32).toString('hex');

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

interface ActiveSession {
  sessionId: string;
  sessionToken: string;
  gameSlug: GameSlug;
  seed: string;
  uid: string | null;
  startedAt: number;
  expiresAt: number;
  used: boolean;
}

const activeSessions = new Map<string, ActiveSession>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const contactInbox: Array<{
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}> = [];

function signSessionToken(sessionId: string, gameSlug: string, seed: string, startedAt: number): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${sessionId}:${gameSlug}:${seed}:${startedAt}`)
    .digest('hex');
}

function createRateLimiter(windowMs: number, maxHits: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxHits) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment before trying again.' });
      return;
    }
    bucket.count++;
    next();
  };
}

function verifyOriginOnMutations(req: Request, res: Response, next: NextFunction) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        res.status(403).json({ error: 'Cross-origin mutation rejected.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid origin header.' });
      return;
    }
  }
  next();
}

async function optionalVerifyUser(req: Request): Promise<{ uid: string; email?: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
      audience: firebaseConfig.projectId,
    });
    if (typeof payload.sub === 'string' && payload.sub.length > 0) {
      return {
        uid: payload.sub,
        email: typeof payload.email === 'string' ? payload.email : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use('/api', verifyOriginOnMutations);

  // Periodic cleanup of expired game sessions
  setInterval(() => {
    const now = Date.now();
    for (const [id, s] of activeSessions.entries()) {
      if (s.expiresAt < now) {
        activeSessions.delete(id);
      }
    }
  }, 60_000).unref();

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'BrainArena',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({
      games: SEED_GAMES,
      settings: DEFAULT_SITE_SETTINGS,
      dailyDateKey: getTodayDateKey(),
    });
  });

  app.post('/api/sessions/start', createRateLimiter(60_000, 40), async (req, res) => {
    const { gameSlug, isDaily } = req.body as { gameSlug?: string; isDaily?: boolean };
    const game = SEED_GAMES.find((g) => g.slug === gameSlug);
    if (!game) {
      res.status(400).json({ error: 'Unknown game identifier.' });
      return;
    }

    const user = await optionalVerifyUser(req);
    const sessionId = crypto.randomUUID();
    const startedAt = Date.now();
    const expiresAt = startedAt + 30 * 60 * 1000;
    const dateKey = getTodayDateKey();
    const seed =
      game.slug === 'daily-challenge' || isDaily
        ? `daily-${dateKey}-${game.slug}`
        : `${game.slug}-${crypto.randomBytes(6).toString('hex')}`;
    const sessionToken = signSessionToken(sessionId, game.slug, seed, startedAt);

    activeSessions.set(sessionId, {
      sessionId,
      sessionToken,
      gameSlug: game.slug,
      seed,
      uid: user?.uid ?? null,
      startedAt,
      expiresAt,
      used: false,
    });

    // Build game-specific initial challenge without exposing answers
    let challengeData: Record<string, unknown> = {};
    if (game.slug === 'math-challenge') {
      const rounds = generateMathRounds(seed, 12).map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options,
      }));
      challengeData = { rounds };
    } else if (game.slug === 'number-puzzle') {
      challengeData = { initialBoard: createSolvableBoard(seed) };
    } else if (game.slug === 'word-challenge') {
      const wp = generateWordPuzzle(seed);
      challengeData = {
        letters: wp.letters,
        hintTheme: wp.hintTheme,
        totalValidCount: wp.validWords.length,
        pangramLength: wp.pangram.length,
      };
    } else if (game.slug === 'daily-challenge') {
      challengeData = { dateKey, targetScore: 2200, bonusXp: DEFAULT_SITE_SETTINGS.dailyChallengeBonusXp };
    } else {
      challengeData = { defaultPairs: 8 };
    }

    res.json({
      sessionId,
      sessionToken,
      seed,
      gameSlug: game.slug,
      startedAt,
      challengeData,
    });
  });

  app.post('/api/sessions/word-check', createRateLimiter(60_000, 120), (req, res) => {
    const { sessionId, sessionToken, word } = req.body as {
      sessionId?: string;
      sessionToken?: string;
      word?: string;
    };
    if (!sessionId || !sessionToken || typeof word !== 'string') {
      res.status(400).json({ error: 'Missing word check parameters.' });
      return;
    }
    const session = activeSessions.get(sessionId);
    if (!session || session.used || session.sessionToken !== sessionToken || session.gameSlug !== 'word-challenge') {
      res.status(403).json({ error: 'Invalid or inactive word challenge session.' });
      return;
    }
    const cleaned = word.trim().toUpperCase();
    const puzzle = generateWordPuzzle(session.seed);
    const valid = puzzle.validWords.includes(cleaned);
    const isPangram = cleaned === puzzle.pangram;
    const wordPoints = valid ? cleaned.length * 45 + (isPangram ? 450 : 0) : 0;
    res.json({ valid, word: cleaned, isPangram, wordPoints });
  });

  app.post('/api/sessions/finish', createRateLimiter(60_000, 30), async (req, res) => {
    const body = req.body as Partial<SessionSubmissionPayload> & {
      sessionId?: string;
      sessionToken?: string;
    };

    if (!body.sessionId || !body.sessionToken || !body.gameSlug) {
      res.status(400).json({ error: 'Missing required session token or game identifier.' });
      return;
    }

    const session = activeSessions.get(body.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Game session not found or expired.' });
      return;
    }
    if (session.used) {
      res.status(409).json({ error: 'Game session already submitted.' });
      return;
    }
    if (session.gameSlug !== body.gameSlug || session.sessionToken !== body.sessionToken) {
      res.status(403).json({ error: 'Invalid session verification signature.' });
      return;
    }

    const user = await optionalVerifyUser(req);
    if (session.uid && (!user || user.uid !== session.uid)) {
      res.status(401).json({ error: 'Authenticated player mismatch for session.' });
      return;
    }

    const serverDurationMs = Math.max(1000, Date.now() - session.startedAt);
    const effectiveDurationMs =
      typeof body.durationMs === 'number' && body.durationMs >= 2000 && body.durationMs <= serverDurationMs + 2500
        ? Math.round(body.durationMs)
        : serverDurationMs;

    const verification = computeServerScore({
      gameSlug: session.gameSlug,
      seed: session.seed,
      durationMs: effectiveDurationMs,
      memoryProof: body.memoryProof,
      mathProof: body.mathProof,
      puzzleProof: body.puzzleProof,
      wordProof: body.wordProof,
      dailyProof: body.dailyProof,
    });

    if (!verification.valid) {
      res.status(422).json({ error: verification.reason || 'Score validation failed.' });
      return;
    }

    session.used = true;

    // For Word Challenge, return full validWords after completion so the player can review missed words
    const extraReview =
      session.gameSlug === 'word-challenge'
        ? {
            allValidWords: generateWordPuzzle(session.seed).validWords,
            pangram: generateWordPuzzle(session.seed).pangram,
          }
        : undefined;

    res.json({
      verified: true,
      sessionId: session.sessionId,
      sessionToken: session.sessionToken,
      gameSlug: session.gameSlug,
      score: verification.score,
      accuracy: verification.accuracy,
      xpEarned: verification.xpEarned,
      durationMs: verification.durationMs,
      extraReview,
    });
  });

  app.post('/api/contact', createRateLimiter(300_000, 8), (req, res) => {
    const { name, email, subject, message } = req.body as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      name.trim().length > 80 ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof subject !== 'string' ||
      subject.trim().length < 3 ||
      subject.trim().length > 120 ||
      typeof message !== 'string' ||
      message.trim().length < 10 ||
      message.trim().length > 2000
    ) {
      res.status(400).json({ error: 'Please complete all fields with valid contact information.' });
      return;
    }

    const entry = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };
    contactInbox.push(entry);
    if (contactInbox.length > 200) {
      contactInbox.shift();
    }

    res.status(201).json({
      received: true,
      id: entry.id,
      message: 'Your inquiry has been logged for the BrainArena team.',
    });
  });

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send('User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n');
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = `${req.protocol}://${req.get('host')}`;
    const urls = [
      '/',
      '/games',
      '/daily',
      '/leaderboard',
      '/about',
      '/contact',
      '/privacy',
      '/terms',
      ...SEED_GAMES.map((g) => `/play/${g.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${base}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts missing. Run npm run build.');
      }
    });
  }

  return app;
}

if (process.env.NODE_ENV !== 'test') {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`BrainArena server running on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start BrainArena server:', err);
      process.exit(1);
    });
}
