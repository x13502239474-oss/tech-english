import { describe, expect, it } from 'vitest';
import { searchVocabulary } from '../search';
import { vocabIndex } from '../vocabIndex';

describe('Global vocabulary search', () => {
  it('finds exact English headwords case-insensitively and ranks them first', () => {
    const hits = searchVocabulary(vocabIndex.entries, 'context');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].entry.word).toBe('Context');
  });

  it('finds Chinese definitions accurately', () => {
    const hits = searchVocabulary(vocabIndex.entries, '上下文');
    expect(hits.some((h) => h.entry.word === 'Context')).toBe(true);
  });

  it('finds technical abbreviations and full forms', () => {
    const ragHits = searchVocabulary(vocabIndex.entries, 'rag');
    expect(ragHits[0]?.entry.word).toBe('RAG');

    const corsHits = searchVocabulary(vocabIndex.entries, 'cors');
    expect(corsHits[0]?.entry.word).toBe('CORS');
  });

  it('supports fuzzy matching for minor typos', () => {
    const hits = searchVocabulary(vocabIndex.entries, 'idempotncy');
    expect(hits.some((h) => h.entry.word === 'Idempotency')).toBe(true);
  });
});
