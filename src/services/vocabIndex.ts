import categoriesData from '../data/categories.json';
import vocabularyData from '../data/vocabulary.json';
import type { CategoryId, CategoryMeta, VocabEntry } from '../types/vocab';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const CATEGORIES: CategoryMeta[] = categoriesData as CategoryMeta[];
export const CATEGORY_BY_ID = new Map<CategoryId, CategoryMeta>(
  CATEGORIES.map((c) => [c.id, c])
);

const entries = (vocabularyData as VocabEntry[])
  .slice()
  .sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' }));

const byId = new Map<string, VocabEntry>();
const byLowerWord = new Map<string, VocabEntry>();
const byCompactWord = new Map<string, VocabEntry>();
const byCategory = new Map<CategoryId, VocabEntry[]>();
const byLetter = new Map<string, VocabEntry[]>();

for (const c of CATEGORIES) {
  byCategory.set(c.id, []);
}
for (const letter of ALPHABET) {
  byLetter.set(letter, []);
}

for (const entry of entries) {
  byId.set(entry.id, entry);
  const lower = entry.word.toLowerCase();
  byLowerWord.set(lower, entry);
  byCompactWord.set(lower.replace(/[^a-z0-9]/g, ''), entry);

  for (const catId of entry.categories) {
    const bucket = byCategory.get(catId);
    if (bucket) bucket.push(entry);
  }

  const letterBucket = byLetter.get(entry.letter);
  if (letterBucket) {
    letterBucket.push(entry);
  }
}

export const vocabIndex = {
  entries,
  total: entries.length,
  byId,
  byLowerWord,
  byCompactWord,
  byCategory,
  byLetter,
  findByText(text: string): VocabEntry | undefined {
    const clean = text.trim().toLowerCase();
    return (
      byLowerWord.get(clean) ??
      byCompactWord.get(clean.replace(/[^a-z0-9]/g, ''))
    );
  },
};
