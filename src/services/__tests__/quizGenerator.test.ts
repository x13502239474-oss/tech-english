import { describe, expect, it } from 'vitest';
import { generateQuizQuestions, isSpellingMatch, type QuizMode } from '../quizGenerator';
import { vocabIndex } from '../vocabIndex';

const ALL_MODES: QuizMode[] = [
  'en-to-zh',
  'zh-to-en',
  'spelling',
  'listening',
  'fill-blank',
  'multiple-choice',
  'tech-context',
];

describe('Quiz generator quality & non-duplication', () => {
  it('generates valid questions for all 7 quiz modes with zero duplicate options', () => {
    const pool = vocabIndex.entries.slice(0, 120);

    for (const mode of ALL_MODES) {
      const questions = generateQuizQuestions(pool, vocabIndex.entries, mode, 10);
      expect(questions.length).toBeGreaterThan(0);

      for (const q of questions) {
        if (q.mode === 'spelling') {
          expect(isSpellingMatch(q.target.word.toLowerCase(), q.correctAnswer)).toBe(true);
          continue;
        }
        expect(q.options?.length).toBe(4);
        const labels = q.options!.map((o) => o.label.trim().toLowerCase());
        expect(new Set(labels).size).toBe(4);

        const ids = q.options!.map((o) => o.id);
        expect(new Set(ids).size).toBe(4);
        expect(ids).toContain(q.correctAnswer);

        if (q.mode === 'fill-blank') {
          expect(q.sentenceWithBlank).toContain('________');
        }
      }
    }
  });

  it('matches dictation spelling across casing, whitespace, phrases, and hyphens', () => {
    expect(isSpellingMatch('  context  ', 'Context')).toBe(true);
    expect(isSpellingMatch('context   window', 'Context Window')).toBe(true);
    expect(isSpellingMatch('fine-tuning', 'Fine-tuning')).toBe(true);
    expect(isSpellingMatch('rag', 'RAG')).toBe(true);
    expect(isSpellingMatch('contxt', 'Context')).toBe(false);
  });
});
