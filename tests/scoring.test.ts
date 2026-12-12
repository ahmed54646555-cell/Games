import { describe, expect, it } from 'vitest';
import {
  calculateLevelFromXp,
  computeServerScore,
  createSolvableBoard,
  generateMathRounds,
  generateWordPuzzle,
  isSolvableFifteenPuzzle,
  isSolvedFifteenBoard,
} from '../src/shared/scoring.ts';

describe('BrainArena Core Scoring & Game Verification', () => {
  it('computes deterministic level progression from XP', () => {
    expect(calculateLevelFromXp(0).level).toBe(1);
    expect(calculateLevelFromXp(100).level).toBe(2);
    expect(calculateLevelFromXp(900).level).toBe(4);
  });

  it('generates guaranteed-solvable 4x4 15-puzzle boards', () => {
    const board = createSolvableBoard('test-seed-123');
    expect(board).toHaveLength(16);
    expect(isSolvableFifteenPuzzle(board)).toBe(true);
    expect(isSolvedFifteenBoard(board)).toBe(false);
  });

  it('rejects unsolved 15-puzzle submissions server-side', () => {
    const unsolved = createSolvableBoard('seed-abc');
    const result = computeServerScore({
      gameSlug: 'number-puzzle',
      seed: 'seed-abc',
      durationMs: 25000,
      puzzleProof: { board: unsolved, moves: 42 },
    });
    expect(result.valid).toBe(false);
  });

  it('awards verified score for solved 15-puzzle submissions', () => {
    const solved = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
    const result = computeServerScore({
      gameSlug: 'number-puzzle',
      seed: 'seed-abc',
      durationMs: 42000,
      puzzleProof: { board: solved, moves: 48 },
    });
    expect(result.valid).toBe(true);
    expect(result.score).toBeGreaterThan(1500);
    expect(result.xpEarned).toBeGreaterThan(70);
  });

  it('grades Math Challenge answers independently on the server', () => {
    const seed = 'math-seed-2026';
    const rounds = generateMathRounds(seed, 12);
    expect(rounds).toHaveLength(12);

    const perfectResult = computeServerScore({
      gameSlug: 'math-challenge',
      seed,
      durationMs: 24000,
      mathProof: {
        answers: rounds.map((r) => ({ id: r.id, selected: r.answer })),
      },
    });

    const wrongResult = computeServerScore({
      gameSlug: 'math-challenge',
      seed,
      durationMs: 24000,
      mathProof: {
        answers: rounds.map((r) => ({ id: r.id, selected: r.answer + 999 })),
      },
    });

    expect(perfectResult.valid).toBe(true);
    expect(perfectResult.accuracy).toBe(100);
    expect(wrongResult.accuracy).toBe(0);
    expect(perfectResult.score).toBeGreaterThan(wrongResult.score);
  });

  it('rejects fabricated words in Word Challenge and scores valid dictionary words', () => {
    const seed = 'word-seed-77';
    const puzzle = generateWordPuzzle(seed);
    const result = computeServerScore({
      gameSlug: 'word-challenge',
      seed,
      durationMs: 45000,
      wordProof: {
        foundWords: [puzzle.pangram, 'ZZZZZZFAKE'],
        hintsUsed: 0,
      },
    });
    expect(result.valid).toBe(true);
    // Only the valid pangram counts
    expect(result.score).toBe(puzzle.pangram.length * 45 + 450);
  });

  it('rejects impossibly fast Memory Match completions', () => {
    const result = computeServerScore({
      gameSlug: 'memory-match',
      seed: 'mem-seed-1',
      durationMs: 2100, // < 8 * 550ms
      memoryProof: { pairs: 8, flips: 16, mismatches: 0, completed: true },
    });
    expect(result.valid).toBe(false);
  });
});
