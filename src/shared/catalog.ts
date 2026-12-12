export type GameCategory = 'Memory' | 'Math' | 'Logic' | 'Word' | 'Arcade';
export type GameSlug =
  | 'memory-match'
  | 'math-challenge'
  | 'number-puzzle'
  | 'word-challenge'
  | 'daily-challenge';

export interface GameDefinition {
  id: string;
  slug: GameSlug;
  title: string;
  category: GameCategory;
  difficulty: 'Adaptive' | 'Standard' | 'Competitive';
  description: string;
  rulesSummary: string;
  avgMinutes: number;
  maxScoreCap: number;
  baseXp: number;
  engine: 'dom' | 'phaser';
  isPublished: boolean;
  isFeatured: boolean;
  playCount: number;
  imageUrl: string;
  controlsHint: string;
}

export interface AchievementDefinition {
  key: string;
  title: string;
  description: string;
  xpReward: number;
  category: string;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  maintenanceMode: boolean;
  adsEnabled: boolean;
  dailyChallengeBonusXp: number;
  registrationOpen: boolean;
}

export const GAME_CATEGORIES: ('All' | GameCategory)[] = [
  'All',
  'Memory',
  'Math',
  'Logic',
  'Word',
  'Arcade',
];

export const SEED_GAMES: GameDefinition[] = [
  {
    id: 'memory-match',
    slug: 'memory-match',
    title: 'Memory Match',
    category: 'Memory',
    difficulty: 'Adaptive',
    description:
      'Locate matching geometric sigils across a precision grid while building consecutive match combos and minimizing total flips.',
    rulesSummary:
      'Flip two tiles per turn. Consecutive matches build a combo multiplier; completing the board with fewer flips earns higher accuracy.',
    avgMinutes: 2,
    maxScoreCap: 3500,
    baseXp: 90,
    engine: 'dom',
    isPublished: true,
    isFeatured: true,
    playCount: 1420,
    imageUrl: '/src/assets/images/game_memory_match_1797068367891.jpg',
    controlsHint: 'Click or Tap tiles to reveal · R to restart',
  },
  {
    id: 'math-challenge',
    slug: 'math-challenge',
    title: 'Math Challenge',
    category: 'Math',
    difficulty: 'Competitive',
    description:
      'Solve rapid-fire arithmetic, multi-step expressions, and missing-operand equations before the arena clock expires.',
    rulesSummary:
      'Answer 12 server-seeded rounds. Speed and unbroken answer streaks multiply points, and every answer is verified on the server.',
    avgMinutes: 2,
    maxScoreCap: 4200,
    baseXp: 110,
    engine: 'dom',
    isPublished: true,
    isFeatured: true,
    playCount: 1890,
    imageUrl: '/src/assets/images/game_math_challenge_1797068366952.jpg',
    controlsHint: 'Number keys or buttons to answer · Enter to submit',
  },
  {
    id: 'number-puzzle',
    slug: 'number-puzzle',
    title: 'Number Puzzle',
    category: 'Logic',
    difficulty: 'Standard',
    description:
      'Arrange 15 brushed titanium tiles into ascending numerical order inside a 4x4 matrix using the fewest possible slides.',
    rulesSummary:
      'Slide tiles adjacent to the empty slot until ordered 1–15. Every board is parity-checked for guaranteed solvability.',
    avgMinutes: 4,
    maxScoreCap: 4000,
    baseXp: 120,
    engine: 'dom',
    isPublished: true,
    isFeatured: true,
    playCount: 1140,
    imageUrl: '/src/assets/images/game_number_puzzle_1797068366828.jpg',
    controlsHint: 'Click adjacent tile or Arrow keys to slide',
  },
  {
    id: 'word-challenge',
    slug: 'word-challenge',
    title: 'Word Challenge',
    category: 'Word',
    difficulty: 'Standard',
    description:
      'Construct valid English words from a 7-letter tactical rack to uncover the hidden target set before time runs out.',
    rulesSummary:
      'Combine 3 to 7 rack letters to form valid dictionary words. Longer words and full-rack pangrams award major score bonuses.',
    avgMinutes: 3,
    maxScoreCap: 3800,
    baseXp: 105,
    engine: 'dom',
    isPublished: true,
    isFeatured: true,
    playCount: 1310,
    imageUrl: '/src/assets/images/game_word_challenge_1797068367827.jpg',
    controlsHint: 'Type letters or click tiles · Enter to submit · Backspace to undo',
  },
  {
    id: 'daily-challenge',
    slug: 'daily-challenge',
    title: 'Daily Challenge',
    category: 'Arcade',
    difficulty: 'Competitive',
    description:
      'One global deterministic Phaser.js sequence-reflex gauntlet each day. Track illuminated arena nodes and replay exact patterns under escalating speed.',
    rulesSummary:
      'Watch the neural node sequence on the Phaser canvas, then repeat it accurately across 8 escalating waves. All players share today’s seed.',
    avgMinutes: 3,
    maxScoreCap: 5000,
    baseXp: 180,
    engine: 'phaser',
    isPublished: true,
    isFeatured: true,
    playCount: 2340,
    imageUrl: '/src/assets/images/game_daily_challenge_1797068367623.jpg',
    controlsHint: 'Click or tap nodes (or keys 1–9) · Space to start',
  },
];

export const HERO_STAGE_IMAGE = '/src/assets/images/hero_brainarena_stage_1797068367943.jpg';

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    key: 'first_match',
    title: 'Arena Initiate',
    description: 'Complete your first server-verified game session.',
    xpReward: 50,
    category: 'Milestone',
  },
  {
    key: 'daily_contender',
    title: 'Daily Contender',
    description: 'Complete today’s Daily Challenge gauntlet.',
    xpReward: 120,
    category: 'Daily',
  },
  {
    key: 'memory_flawless',
    title: 'Photographic Recall',
    description: 'Finish Memory Match with at least 85% accuracy.',
    xpReward: 100,
    category: 'Memory',
  },
  {
    key: 'math_velocity',
    title: 'Mental Velocity',
    description: 'Score 2,000+ points in Math Challenge.',
    xpReward: 110,
    category: 'Math',
  },
  {
    key: 'puzzle_architect',
    title: 'Matrix Architect',
    description: 'Solve the 4x4 Number Puzzle in under 90 moves.',
    xpReward: 130,
    category: 'Logic',
  },
  {
    key: 'word_savant',
    title: 'Lexicon Tactician',
    description: 'Discover at least 8 valid words in Word Challenge.',
    xpReward: 100,
    category: 'Word',
  },
  {
    key: 'streak_3',
    title: 'Three-Day Cadence',
    description: 'Maintain an active daily play streak for 3 consecutive days.',
    xpReward: 150,
    category: 'Streak',
  },
  {
    key: 'xp_1000',
    title: 'Grandmaster Threshold',
    description: 'Accumulate 1,000 total career XP in BrainArena.',
    xpReward: 200,
    category: 'Progression',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'BrainArena',
  tagline: 'Competitive Mind-Sports & Cognitive Skill Arena',
  maintenanceMode: false,
  adsEnabled: true,
  dailyChallengeBonusXp: 150,
  registrationOpen: true,
};
