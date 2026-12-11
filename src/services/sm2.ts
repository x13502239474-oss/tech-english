import type { DailyLog, ReviewQuality, WordProgress } from '../types/user';
import type { CategoryId, DifficultyLevel, VocabEntry } from '../types/vocab';

const DAY_MS = 24 * 60 * 60 * 1000;

export function getLocalDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getStartOfTodayMs(now = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function getEndOfTodayMs(now = Date.now()): number {
  return getStartOfTodayMs(now) + DAY_MS - 1;
}

/**
 * Compute updated SM-2 spaced repetition state for a single rating.
 * Qualities:
 *   1 = 不会 (reset repetitions, review in 1 day, mark unfamiliar)
 *   3 = 不熟悉 (short interval, ease decreases slightly, mark unfamiliar)
 *   4 = 认识 (standard SM-2 progression, mark mastered after >= 2 successful reps or interval >= 6)
 *   5 = 轻松掌握 (accelerated interval, ease increases, mark mastered)
 */
export function calculateNextReview(
  current: WordProgress | undefined,
  wordId: string,
  quality: ReviewQuality,
  now = Date.now()
): WordProgress {
  const prevEase = current?.easeFactor ?? 2.5;
  const prevReps = current?.repetitions ?? 0;
  const prevInterval = current?.intervalDays ?? 0;

  let nextEase =
    prevEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (nextEase < 1.3) nextEase = 1.3;
  nextEase = Math.round(nextEase * 100) / 100;

  let nextReps = prevReps;
  let nextInterval = 1;

  if (quality < 3) {
    // Forgotten ("不会")
    nextReps = 0;
    nextInterval = 1;
  } else if (quality === 3) {
    // Hard / Unfamiliar ("不熟悉")
    if (prevReps === 0) {
      nextReps = 1;
      nextInterval = 1;
    } else {
      nextReps = prevReps + 1;
      nextInterval = Math.max(2, Math.round(prevInterval * 1.2));
    }
  } else {
    // Good (4) or Easy (5)
    nextReps = prevReps + 1;
    if (nextReps === 1) {
      nextInterval = quality === 5 ? 4 : 1;
    } else if (nextReps === 2) {
      nextInterval = quality === 5 ? 8 : 6;
    } else {
      const multiplier = quality === 5 ? nextEase * 1.25 : nextEase;
      nextInterval = Math.max(nextReps === 3 ? 6 : 1, Math.round(prevInterval * multiplier));
    }
  }

  let status: WordProgress['status'] = 'learning';
  if (quality <= 3) {
    status = 'unfamiliar';
  } else if (nextReps >= 2 || quality === 5 || nextInterval >= 6) {
    status = 'mastered';
  } else {
    status = 'learning';
  }

  const isCorrect = quality >= 4;

  return {
    wordId,
    status,
    repetitions: nextReps,
    intervalDays: nextInterval,
    easeFactor: nextEase,
    nextReviewAt: now + nextInterval * DAY_MS,
    lastReviewedAt: now,
    firstLearnedAt: current?.firstLearnedAt ?? now,
    reviewCount: (current?.reviewCount ?? 0) + 1,
    correctCount: (current?.correctCount ?? 0) + (isCorrect ? 1 : 0),
    wrongCount: (current?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
    lastQuality: quality,
  };
}

export function previewIntervals(
  current: WordProgress | undefined,
  now = Date.now()
): Record<ReviewQuality, number> {
  return {
    1: calculateNextReview(current, current?.wordId ?? 'preview', 1, now).intervalDays,
    3: calculateNextReview(current, current?.wordId ?? 'preview', 3, now).intervalDays,
    4: calculateNextReview(current, current?.wordId ?? 'preview', 4, now).intervalDays,
    5: calculateNextReview(current, current?.wordId ?? 'preview', 5, now).intervalDays,
  };
}

export interface ReviewQueues {
  dueToday: WordProgress[];
  overdue: WordProgress[];
  wrongWords: WordProgress[];
  unfamiliarWords: WordProgress[];
  masteredWords: WordProgress[];
  learningWords: WordProgress[];
}

export function classifyReviewQueues(
  progressMap: Record<string, WordProgress>,
  now = Date.now()
): ReviewQueues {
  const startOfToday = getStartOfTodayMs(now);
  const endOfToday = getEndOfTodayMs(now);

  const dueToday: WordProgress[] = [];
  const overdue: WordProgress[] = [];
  const wrongWords: WordProgress[] = [];
  const unfamiliarWords: WordProgress[] = [];
  const masteredWords: WordProgress[] = [];
  const learningWords: WordProgress[] = [];

  for (const p of Object.values(progressMap)) {
    if (p.status === 'mastered') masteredWords.push(p);
    if (p.status === 'learning') learningWords.push(p);
    if (p.status === 'unfamiliar') unfamiliarWords.push(p);
    if (p.wrongCount > 0 || p.lastQuality === 1) wrongWords.push(p);

    if (p.nextReviewAt < startOfToday) {
      overdue.push(p);
    } else if (p.nextReviewAt <= endOfToday) {
      dueToday.push(p);
    }
  }

  const byDueAsc = (a: WordProgress, b: WordProgress) => a.nextReviewAt - b.nextReviewAt;
  dueToday.sort(byDueAsc);
  overdue.sort(byDueAsc);
  wrongWords.sort((a, b) => b.wrongCount - a.wrongCount || b.lastReviewedAt - a.lastReviewedAt);
  unfamiliarWords.sort(byDueAsc);
  masteredWords.sort((a, b) => b.lastReviewedAt - a.lastReviewedAt);
  learningWords.sort(byDueAsc);

  return {
    dueToday,
    overdue,
    wrongWords,
    unfamiliarWords,
    masteredWords,
    learningWords,
  };
}

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  basic: 0,
  intermediate: 1,
  advanced: 2,
};

export function selectDailyNewWords(
  entries: VocabEntry[],
  progressMap: Record<string, WordProgress>,
  goal: number,
  scope: string,
  todayNewIds: string[],
  customWordIds?: Set<string>
): VocabEntry[] {
  const remaining = Math.max(0, goal - todayNewIds.length);
  if (remaining === 0) return [];

  let pool = entries.filter((e) => !progressMap[e.id] && !todayNewIds.includes(e.id));

  if (scope.startsWith('cat:')) {
    const catId = scope.slice(4) as CategoryId;
    pool = pool.filter((e) => e.categories.includes(catId));
  } else if (scope.startsWith('diff:')) {
    const diff = scope.slice(5) as DifficultyLevel;
    pool = pool.filter((e) => e.difficulty === diff);
  } else if (scope.startsWith('list:') && customWordIds) {
    pool = pool.filter((e) => customWordIds.has(e.id));
  }

  // Gentle learning curve: basic -> intermediate -> advanced, then alphabetical
  const sorted = [...pool].sort((a, b) => {
    const d = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
    if (d !== 0) return d;
    return a.word.localeCompare(b.word);
  });

  return sorted.slice(0, remaining);
}

export function computeStreak(
  dailyLogs: Record<string, DailyLog>,
  todayStr = getLocalDateStr()
): number {
  const hasActivity = (log?: DailyLog) =>
    Boolean(
      log &&
        (log.newWordIds.length > 0 ||
          log.reviewedWordIds.length > 0 ||
          log.quizAnswered > 0)
    );

  const cursor = new Date(`${todayStr}T00:00:00`);
  if (!hasActivity(dailyLogs[todayStr])) {
    // Check if yesterday had activity so streak doesn't vanish mid-day before today's session
    cursor.setDate(cursor.getDate() - 1);
    if (!hasActivity(dailyLogs[getLocalDateStr(cursor)])) {
      return 0;
    }
  }

  let streak = 0;
  while (true) {
    const key = getLocalDateStr(cursor);
    if (!hasActivity(dailyLogs[key])) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
