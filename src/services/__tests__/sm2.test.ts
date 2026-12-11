import { describe, expect, it } from 'vitest';
import {
  calculateNextReview,
  classifyReviewQueues,
  computeStreak,
  previewIntervals,
} from '../sm2';
import type { DailyLog, WordProgress } from '../../types/user';

describe('SM-2 spaced repetition algorithm', () => {
  const now = new Date('2026-12-11T10:00:00Z').getTime();

  it('progresses intervals on good/easy ratings and resets on forgotten (quality 1)', () => {
    const r1 = calculateNextReview(undefined, 'w-context', 4, now);
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);
    expect(r1.status).toBe('learning');

    const r2 = calculateNextReview(r1, 'w-context', 4, now + 86_400_000);
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(6);
    expect(r2.status).toBe('mastered');

    const r3 = calculateNextReview(r2, 'w-context', 5, now + 7 * 86_400_000);
    expect(r3.repetitions).toBe(3);
    expect(r3.intervalDays).toBeGreaterThan(6);
    expect(r3.status).toBe('mastered');

    const reset = calculateNextReview(r3, 'w-context', 1, now + 10 * 86_400_000);
    expect(reset.repetitions).toBe(0);
    expect(reset.intervalDays).toBe(1);
    expect(reset.status).toBe('unfamiliar');
    expect(reset.wrongCount).toBe(1);
  });

  it('previews distinct intervals across all 4 quality buttons', () => {
    const r1 = calculateNextReview(undefined, 'w-training', 4, now);
    const intervals = previewIntervals(r1, now + 86_400_000);
    expect(intervals[1]).toBe(1);
    expect(intervals[3]).toBeGreaterThanOrEqual(2);
    expect(intervals[4]).toBe(6);
    expect(intervals[5]).toBeGreaterThanOrEqual(8);
  });

  it('classifies dueToday, overdue, wrongWords, unfamiliarWords, and masteredWords accurately', () => {
    const dayMs = 86_400_000;
    const progressMap: Record<string, WordProgress> = {
      a: {
        wordId: 'a',
        status: 'learning',
        repetitions: 1,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: now - 2 * dayMs,
        lastReviewedAt: now - 3 * dayMs,
        firstLearnedAt: now - 3 * dayMs,
        reviewCount: 1,
        correctCount: 1,
        wrongCount: 0,
        lastQuality: 4,
      },
      b: {
        wordId: 'b',
        status: 'unfamiliar',
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.3,
        nextReviewAt: now + 60_000,
        lastReviewedAt: now - dayMs,
        firstLearnedAt: now - dayMs,
        reviewCount: 2,
        correctCount: 0,
        wrongCount: 2,
        lastQuality: 1,
      },
      c: {
        wordId: 'c',
        status: 'mastered',
        repetitions: 3,
        intervalDays: 15,
        easeFactor: 2.6,
        nextReviewAt: now + 15 * dayMs,
        lastReviewedAt: now,
        firstLearnedAt: now - 20 * dayMs,
        reviewCount: 3,
        correctCount: 3,
        wrongCount: 0,
        lastQuality: 5,
      },
    };

    const q = classifyReviewQueues(progressMap, now);
    expect(q.overdue.map((x) => x.wordId)).toEqual(['a']);
    expect(q.dueToday.map((x) => x.wordId)).toEqual(['b']);
    expect(q.wrongWords.map((x) => x.wordId)).toEqual(['b']);
    expect(q.unfamiliarWords.map((x) => x.wordId)).toEqual(['b']);
    expect(q.masteredWords.map((x) => x.wordId)).toEqual(['c']);
  });

  it('computes consecutive study streak properly', () => {
    const logs: Record<string, DailyLog> = {
      '2026-12-09': { date: '2026-12-09', newWordIds: ['a'], reviewedWordIds: [], quizAnswered: 0, quizCorrect: 0 },
      '2026-12-10': { date: '2026-12-10', newWordIds: [], reviewedWordIds: ['a'], quizAnswered: 0, quizCorrect: 0 },
      '2026-12-11': { date: '2026-12-11', newWordIds: ['b'], reviewedWordIds: [], quizAnswered: 0, quizCorrect: 0 },
    };
    expect(computeStreak(logs, '2026-12-11')).toBe(3);
  });
});
