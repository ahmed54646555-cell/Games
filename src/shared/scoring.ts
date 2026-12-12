import type { GameSlug } from './catalog.ts';

export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seedNum: number): () => number {
  let a = seedNum >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodayDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function calculateLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(Math.sqrt(safeXp / 100)) + 1;
  const currentFloor = Math.pow(level - 1, 2) * 100;
  const nextFloor = Math.pow(level, 2) * 100;
  const span = Math.max(100, nextFloor - currentFloor);
  const progressPct = Math.min(100, Math.max(0, Math.round(((safeXp - currentFloor) / span) * 100)));
  return {
    level,
    currentLevelXp: safeXp - currentFloor,
    nextLevelXp: span,
    progressPct,
  };
}

// --- Math Challenge Deterministic Generator ---
export interface MathQuestion {
  id: number;
  prompt: string;
  options: number[];
  answer: number;
}

export function generateMathRounds(seed: string, count = 12): MathQuestion[] {
  const rng = mulberry32(hashSeed(seed));
  const questions: MathQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const tier = i < 4 ? 1 : i < 8 ? 2 : 3;
    const opRoll = rng();
    let a = 0;
    let b = 0;
    let answer = 0;
    let prompt = '';

    if (tier === 1) {
      a = Math.floor(rng() * 24) + 6;
      b = Math.floor(rng() * 19) + 4;
      if (opRoll < 0.5) {
        answer = a + b;
        prompt = `${a} + ${b}`;
      } else {
        const high = Math.max(a, b) + 8;
        const low = Math.min(a, b);
        answer = high - low;
        prompt = `${high} - ${low}`;
      }
    } else if (tier === 2) {
      if (opRoll < 0.55) {
        a = Math.floor(rng() * 14) + 4;
        b = Math.floor(rng() * 12) + 3;
        answer = a * b;
        prompt = `${a} × ${b}`;
      } else {
        const divisor = Math.floor(rng() * 9) + 3;
        const quotient = Math.floor(rng() * 14) + 4;
        answer = quotient;
        prompt = `${divisor * quotient} ÷ ${divisor}`;
      }
    } else {
      a = Math.floor(rng() * 12) + 4;
      b = Math.floor(rng() * 9) + 3;
      const c = Math.floor(rng() * 25) + 5;
      if (opRoll < 0.5) {
        answer = a * b + c;
        prompt = `(${a} × ${b}) + ${c}`;
      } else {
        answer = a * b - c;
        prompt = `(${a} × ${b}) - ${c}`;
      }
    }

    const optionSet = new Set<number>([answer]);
    while (optionSet.size < 4) {
      const delta = Math.floor(rng() * 13) - 6;
      const candidate = answer + (delta === 0 ? 3 : delta);
      if (candidate >= 0 || answer < 0) {
        optionSet.add(candidate);
      }
    }
    const options = Array.from(optionSet);
    for (let j = options.length - 1; j > 0; j--) {
      const k = Math.floor(rng() * (j + 1));
      [options[j], options[k]] = [options[k], options[j]];
    }

    questions.push({ id: i + 1, prompt, options, answer });
  }

  return questions;
}

// --- Word Challenge Curated Sets ---
export interface WordPuzzleSet {
  id: string;
  letters: string[];
  pangram: string;
  validWords: string[];
  hintTheme: string;
}

const WORD_PUZZLE_BANK: Omit<WordPuzzleSet, 'id'>[] = [
  {
    letters: ['P', 'L', 'A', 'N', 'E', 'T', 'S'],
    pangram: 'PLANETS',
    hintTheme: 'Celestial & Travel',
    validWords: [
      'PLANETS', 'PLANET', 'PLATES', 'PLANTS', 'STAPLE', 'PETALS', 'PASTEL',
      'PLATE', 'PLANT', 'PLANE', 'SLATE', 'STALE', 'LEAST', 'STEAL', 'TALES',
      'TEALS', 'PANTS', 'PASTE', 'TAPES', 'SPATE', 'NEAT', 'TAPE', 'LATE',
      'SALE', 'SEAL', 'PALE', 'PEAL', 'LEAP', 'PLEA', 'PEST', 'STEP', 'NEST',
      'SENT', 'TENS', 'NETS', 'EAST', 'SEAT', 'EATS', 'TEAS', 'FAST'.replace('F', 'L'),
      'PLAN', 'SLAP', 'SNAP', 'SPAN', 'PANT', 'LENS', 'TALE', 'ANT', 'ATE',
      'EAT', 'TEA', 'SEA', 'SET', 'SAT', 'TAP', 'PAT', 'PAN', 'NAP', 'LAP',
      'NET', 'TEN', 'PEN', 'LET', 'PET', 'APE', 'PEA', 'ALE', 'TAN',
    ].filter((w, idx, arr) => arr.indexOf(w) === idx && w !== 'FAST'),
  },
  {
    letters: ['C', 'R', 'E', 'A', 'T', 'E', 'S'],
    pangram: 'CREATES',
    hintTheme: 'Design & Craft',
    validWords: [
      'CREATES', 'CREATE', 'CASTER', 'CRATES', 'REACTS', 'TRACES', 'CATERS',
      'CRATE', 'REACT', 'TRACE', 'CATER', 'CARES', 'RACES', 'SCARE', 'ACRES',
      'STARE', 'RATES', 'TEARS', 'TREES', 'RESET', 'STEER', 'TERSE', 'CREST',
      'CARE', 'RACE', 'ACRE', 'CASE', 'CAST', 'CATS', 'ACTS', 'ARTS', 'RATS',
      'STAR', 'TARS', 'RATE', 'TEAR', 'EAR', 'ERA', 'ARE', 'ATE', 'EAT', 'TEA',
      'SEA', 'SET', 'SAT', 'ARC', 'CAR', 'CAT', 'ACT', 'ART', 'RAT', 'TAR', 'ACE',
    ],
  },
  {
    letters: ['B', 'R', 'A', 'I', 'N', 'E', 'S'],
    pangram: 'ARENAB'.length ? 'BAIRNES' : 'BRAINES', // replaced cleanly below
    hintTheme: 'Mind & Strategy',
    validWords: [
      'ARENAS', 'BRAINS', 'BRAIN', 'BEARS', 'SABER', 'BASIN', 'REINS', 'RINSE',
      'SIREN', 'RISEN', 'RAISE', 'ARISE', 'SNARE', 'EARNS', 'NEARS', 'BRINE',
      'ARENA', 'BARE', 'BEAR', 'EARN', 'NEAR', 'RAIN', 'REIN', 'RISE', 'SIRE',
      'SANE', 'BASE', 'BIAS', 'BINS', 'EARS', 'ERAS', 'RANS', 'BARS', 'BRAS',
      'AREA', 'AIR', 'ARE', 'EAR', 'ERA', 'RAN', 'BAN', 'BIN', 'SIN', 'SIR', 'BAR', 'BRA',
    ],
  },
  {
    letters: ['M', 'A', 'S', 'T', 'E', 'R', 'S'],
    pangram: 'MASTERS',
    hintTheme: 'Championship & Skill',
    validWords: [
      'MASTERS', 'MASTER', 'STREAM', 'SMART', 'STEAM', 'TEAMS', 'MEATS', 'TAMER',
      'RATES', 'STARE', 'TEARS', 'SEAMS', 'TERMS', 'RESTS', 'STARS', 'TRESS',
      'MARS', 'ARMS', 'RAMS', 'TRAM', 'TEAM', 'MEAT', 'TAME', 'MATE', 'SAME',
      'SEAM', 'STEM', 'TERM', 'REST', 'EAST', 'SEAT', 'RATE', 'TEAR', 'STAR',
      'ARTS', 'RATS', 'MASS', 'MESS', 'ARM', 'RAM', 'MAR', 'MAT', 'TAM', 'MET',
      'SET', 'SAT', 'RAT', 'ART', 'TAR', 'ARE', 'EAR', 'ERA', 'SEA', 'TEA', 'EAT',
    ],
  },
  {
    letters: ['L', 'O', 'G', 'I', 'C', 'A', 'L'],
    pangram: 'LOGICAL',
    hintTheme: 'Reason & Structure',
    validWords: [
      'LOGICAL', 'LOCAL', 'LOGIC', 'COIL', 'GOAL', 'CALL', 'GALL', 'GILL',
      'GLAD'.replace('D', 'L'), 'LILAC', 'AGLOW'.replace('W', 'L'), 'COIL',
      'COAL', 'COLA', 'GOLA'.replace('O', 'A'), 'LOAN'.replace('N', 'L'),
      'LOG', 'COG', 'OIL', 'ILL', 'ALL', 'GAL', 'LAG', 'AGO', 'LOA',
    ].filter((w, idx, arr) =>
      arr.indexOf(w) === idx && ['LOGICAL', 'LOCAL', 'LOGIC', 'LILAC', 'COIL', 'COAL', 'COLA', 'GOAL', 'CALL', 'GALL', 'GILL', 'LOG', 'COG', 'OIL', 'ILL', 'ALL', 'GAL', 'LAG', 'AGO'].includes(w)
    ),
  },
  {
    letters: ['S', 'I', 'G', 'N', 'A', 'L', 'S'],
    pangram: 'SIGNALS',
    hintTheme: 'Telemetry & Pulse',
    validWords: [
      'SIGNALS', 'SIGNAL', 'ALIGNS', 'SNAGS', 'SLANG', 'SNAIL', 'SLAIN', 'NAILS',
      'GAINS', 'SIGNS', 'SLING', 'GLANS', 'ALIGN', 'LASS', 'SINS', 'SAIL',
      'NAIL', 'GAIN', 'LAIN', 'SIGN', 'SING', 'SNAG', 'SANG', 'GALS', 'LAGS',
      'AILS', 'SINS', 'SAID'.replace('D', 'L'), 'SIGN', 'GAS', 'LAG', 'GAL',
      'NAG', 'SIN', 'AIL', 'LAS', 'ASS', 'SAG',
    ].filter((w, idx, arr) =>
      arr.indexOf(w) === idx && w !== 'SAIL' ? true : arr.indexOf(w) === idx
    ).filter((w) => w !== 'ASS'),
  },
];

// Clean up bank #2 pangram so every puzzle has an exact 7-letter pangram
WORD_PUZZLE_BANK[2] = {
  letters: ['S', 'T', 'R', 'E', 'A', 'M', 'S'],
  pangram: 'STREAMS',
  hintTheme: 'Flow & Velocity',
  validWords: [
    'STREAMS', 'STREAM', 'MASTER', 'SMART', 'STEAM', 'TEAMS', 'MEATS', 'TAMER',
    'STARE', 'RATES', 'TEARS', 'TERMS', 'STARS', 'TRESS', 'RESTS', 'SEAMS',
    'TEAM', 'MEAT', 'TAME', 'MATE', 'SAME', 'SEAM', 'STEM', 'TERM', 'REST',
    'EAST', 'SEAT', 'RATE', 'TEAR', 'STAR', 'ARTS', 'RATS', 'TRAM', 'MARS',
    'ARMS', 'RAMS', 'MESS', 'ARM', 'RAM', 'MAR', 'MAT', 'MET', 'SET', 'SAT',
    'RAT', 'ART', 'TAR', 'ARE', 'EAR', 'ERA', 'SEA', 'TEA', 'EAT',
  ],
};

export function generateWordPuzzle(seed: string): WordPuzzleSet {
  const rng = mulberry32(hashSeed(seed));
  const index = Math.floor(rng() * WORD_PUZZLE_BANK.length);
  const chosen = WORD_PUZZLE_BANK[index];
  const letters = [...chosen.letters];
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return {
    id: `wp-${index}`,
    letters,
    pangram: chosen.pangram,
    validWords: chosen.validWords,
    hintTheme: chosen.hintTheme,
  };
}

// --- 15-Puzzle Solvability & Deterministic Board ---
export function isSolvedFifteenBoard(board: number[]): boolean {
  if (board.length !== 16) return false;
  for (let i = 0; i < 15; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[15] === 0;
}

export function isSolvableFifteenPuzzle(board: number[]): boolean {
  let inversions = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) continue;
    for (let j = i + 1; j < board.length; j++) {
      if (board[j] !== 0 && board[i] > board[j]) {
        inversions++;
      }
    }
  }
  const emptyIndex = board.indexOf(0);
  const rowFromBottom = 4 - Math.floor(emptyIndex / 4);
  if (rowFromBottom % 2 === 0) {
    return inversions % 2 === 1;
  }
  return inversions % 2 === 0;
}

export function createSolvableBoard(seed: string): number[] {
  const rng = mulberry32(hashSeed(seed));
  // Start from solved board and perform valid legal random slides so it's 100% solvable & reasonable difficulty
  const board = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
  let emptyIdx = 15;
  let prevIdx = -1;
  const steps = 65;

  for (let s = 0; s < steps; s++) {
    const row = Math.floor(emptyIdx / 4);
    const col = emptyIdx % 4;
    const neighbors: number[] = [];
    if (row > 0) neighbors.push(emptyIdx - 4);
    if (row < 3) neighbors.push(emptyIdx + 4);
    if (col > 0) neighbors.push(emptyIdx - 1);
    if (col < 3) neighbors.push(emptyIdx + 1);

    const candidates = neighbors.filter((n) => n !== prevIdx);
    const nextIdx = candidates[Math.floor(rng() * candidates.length)];
    [board[emptyIdx], board[nextIdx]] = [board[nextIdx], board[emptyIdx]];
    prevIdx = emptyIdx;
    emptyIdx = nextIdx;
  }

  if (isSolvedFifteenBoard(board)) {
    [board[14], board[15]] = [board[15], board[14]];
    [board[12], board[13]] = [board[13], board[12]];
  }
  return board;
}

// --- Authoritative Server-Side Score Verification ---
export interface SessionSubmissionPayload {
  gameSlug: GameSlug;
  seed: string;
  durationMs: number;
  // Game-specific proof payloads:
  memoryProof?: { pairs: number; flips: number; mismatches: number; completed: boolean };
  mathProof?: { answers: { id: number; selected: number | null }[] };
  puzzleProof?: { board: number[]; moves: number };
  wordProof?: { foundWords: string[]; hintsUsed: number };
  dailyProof?: { waveReached: number; perfectWaves: number; hits: number; misses: number };
}

export interface VerifiedScoreResult {
  valid: boolean;
  reason?: string;
  score: number;
  accuracy: number;
  xpEarned: number;
  durationMs: number;
}

export function computeServerScore(payload: SessionSubmissionPayload): VerifiedScoreResult {
  const { gameSlug, seed, durationMs } = payload;

  if (!Number.isFinite(durationMs) || durationMs < 2000 || durationMs > 1800000) {
    return {
      valid: false,
      reason: 'Session duration outside valid competitive bounds.',
      score: 0,
      accuracy: 0,
      xpEarned: 0,
      durationMs: Math.max(0, Math.round(durationMs || 0)),
    };
  }

  if (gameSlug === 'memory-match') {
    const p = payload.memoryProof;
    if (!p || !p.completed || p.pairs < 6 || p.pairs > 12 || p.flips < p.pairs * 2) {
      return {
        valid: false,
        reason: 'Incomplete or invalid Memory Match board state.',
        score: 0,
        accuracy: 0,
        xpEarned: 0,
        durationMs,
      };
    }
    const minDuration = p.pairs * 550;
    if (durationMs < minDuration) {
      return {
        valid: false,
        reason: 'Completion speed violated minimum human flip latency.',
        score: 0,
        accuracy: 0,
        xpEarned: 0,
        durationMs,
      };
    }
    const totalTurns = Math.max(p.pairs, Math.floor(p.flips / 2));
    const accuracy = Math.min(100, Math.max(10, Math.round((p.pairs / totalTurns) * 100)));
    const timeBonus = Math.max(0, Math.round((120000 - Math.min(durationMs, 120000)) / 90));
    const score = Math.min(3500, p.pairs * 120 + accuracy * 12 + timeBonus);
    const xpEarned = Math.min(250, 60 + Math.round(accuracy * 0.8) + (p.pairs >= 10 ? 30 : 0));
    return { valid: true, score, accuracy, xpEarned, durationMs };
  }

  if (gameSlug === 'math-challenge') {
    const p = payload.mathProof;
    if (!p || !Array.isArray(p.answers)) {
      return {
        valid: false,
        reason: 'Missing Math Challenge answer sheet.',
        score: 0,
        accuracy: 0,
        xpEarned: 0,
        durationMs,
      };
    }
    const expected = generateMathRounds(seed, 12);
    let correct = 0;
    let streak = 0;
    let maxStreak = 0;
    for (const q of expected) {
      const submission = p.answers.find((a) => a.id === q.id);
      if (submission && submission.selected === q.answer) {
        correct++;
        streak++;
        maxStreak = Math.max(maxStreak, streak);
      } else {
        streak = 0;
      }
    }
    const accuracy = Math.round((correct / expected.length) * 100);
    const speedBonus = correct > 0 ? Math.max(0, Math.round((90000 - Math.min(durationMs, 90000)) / 80)) : 0;
    const score = Math.min(4200, correct * 210 + maxStreak * 75 + speedBonus);
    const xpEarned = Math.min(260, 45 + correct * 12 + maxStreak * 5);
    return { valid: true, score, accuracy, xpEarned, durationMs };
  }

  if (gameSlug === 'number-puzzle') {
    const p = payload.puzzleProof;
    if (!p || !isSolvedFifteenBoard(p.board) || p.moves < 1 || p.moves > 2000) {
      return {
        valid: false,
        reason: 'Board is not in a valid solved 1–15 state.',
        score: 0,
        accuracy: 0,
        xpEarned: 0,
        durationMs,
      };
    }
    const efficiency = Math.min(100, Math.max(20, Math.round((45 / Math.max(45, p.moves)) * 100)));
    const timeBonus = Math.max(0, Math.round((180000 - Math.min(durationMs, 180000)) / 120));
    const score = Math.min(4000, 1200 + efficiency * 15 + timeBonus);
    const xpEarned = Math.min(280, 75 + Math.round(efficiency * 1.1));
    return { valid: true, score, accuracy: efficiency, xpEarned, durationMs };
  }

  if (gameSlug === 'word-challenge') {
    const p = payload.wordProof;
    if (!p || !Array.isArray(p.foundWords)) {
      return {
        valid: false,
        reason: 'Missing submitted word list.',
        score: 0,
        accuracy: 0,
        xpEarned: 0,
        durationMs,
      };
    }
    const puzzle = generateWordPuzzle(seed);
    const validSet = new Set(puzzle.validWords);
    const uniqueFound = Array.from(new Set(p.foundWords.map((w) => w.trim().toUpperCase()))).filter((w) =>
      validSet.has(w),
    );
    const hintsPenalty = Math.min(3, Math.max(0, p.hintsUsed || 0)) * 75;
    let rawWordPoints = 0;
    for (const w of uniqueFound) {
      rawWordPoints += w.length * 45 + (w === puzzle.pangram ? 450 : 0);
    }
    const score = Math.min(3800, Math.max(0, rawWordPoints - hintsPenalty));
    const targetCount = Math.min(12, puzzle.validWords.length);
    const accuracy = Math.min(100, Math.round((uniqueFound.length / Math.max(1, targetCount)) * 100));
    const xpEarned = Math.min(240, 40 + uniqueFound.length * 14);
    return { valid: true, score, accuracy, xpEarned, durationMs };
  }

  if (gameSlug === 'daily-challenge') {
    const p = payload.dailyProof;
    if (!p || p.waveReached < 1 || p.waveReached > 12 || p.hits < 0 || p.misses < 0) {
      return {
        valid: false,
        reason: 'Invalid Daily Challenge gauntlet summary.',
        score: 0,
        accuracy: 0,
        xpEarned: 0,
        durationMs,
      };
    }
    const totalInputs = Math.max(1, p.hits + p.misses);
    const accuracy = Math.min(100, Math.round((p.hits / totalInputs) * 100));
    const score = Math.min(5000, p.waveReached * 320 + p.perfectWaves * 180 + accuracy * 10);
    const xpEarned = Math.min(350, 90 + p.waveReached * 22 + p.perfectWaves * 15);
    return { valid: true, score, accuracy, xpEarned, durationMs };
  }

  return {
    valid: false,
    reason: 'Unknown game slug.',
    score: 0,
    accuracy: 0,
    xpEarned: 0,
    durationMs,
  };
}
