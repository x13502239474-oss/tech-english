import { describe, expect, it } from 'vitest';
import { ALPHABET, CATEGORIES, vocabIndex } from '../vocabIndex';

const MANDATORY_GENERAL_AND_TECH_SEEDS = [
  'Context',
  'Confirm',
  'Contact',
  'Training',
  'Learning',
  'Understanding',
  'Processing',
  'Reasoning',
  'Recognition',
  'Prediction',
  'Classification',
  'Generation',
  'Evaluation',
  'Optimization',
  'Configuration',
  'Installation',
  'Integration',
  'Management',
  'Development',
  'Available',
  'Relevant',
  'Specific',
  'Appropriate',
  'Accurate',
  'Efficient',
  'Effective',
  'Potential',
  'Previous',
  'Additional',
  'Required',
  'Optional',
  'Maintain',
  'Preserve',
  'Retrieve',
  'Extract',
  'Determine',
  'Identify',
  'Implement',
  'Configure',
  'Validate',
  'Verify',
  'Ensure',
  'Idempotency',
  'Orchestration',
  'Quantization',
  'Serialization',
  'Concurrency',
  'Context Window',
  'Tool Calling',
  'Function Calling',
  'RAG',
  'CORS',
];

describe('Vocabulary data integrity & architecture guarantees', () => {
  it('contains 1,500-1,700 unique deduplicated entries', () => {
    expect(vocabIndex.total).toBeGreaterThanOrEqual(1500);
    expect(vocabIndex.total).toBeLessThanOrEqual(1700);

    const ids = new Set(vocabIndex.entries.map((e) => e.id));
    expect(ids.size).toBe(vocabIndex.total);
  });

  it('includes all 12 populated categories and all 26 A-Z letters', () => {
    expect(CATEGORIES.length).toBe(12);
    for (const cat of CATEGORIES) {
      const list = vocabIndex.byCategory.get(cat.id) ?? [];
      expect(list.length).toBeGreaterThanOrEqual(60);
    }

    for (const letter of ALPHABET) {
      const list = vocabIndex.byLetter.get(letter) ?? [];
      expect(list.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('includes >= 150 phrases and >= 50 abbreviations', () => {
    const phrases = vocabIndex.entries.filter((e) => e.entryType === 'phrase');
    const abbrs = vocabIndex.entries.filter((e) => e.entryType === 'abbreviation');
    expect(phrases.length).toBeGreaterThanOrEqual(150);
    expect(abbrs.length).toBeGreaterThanOrEqual(50);
  });

  it('contains all mandatory seed words with valid IPA, examples, and multi-sense richness', () => {
    for (const seed of MANDATORY_GENERAL_AND_TECH_SEEDS) {
      const found = vocabIndex.findByText(seed);
      expect(found, `Missing mandatory seed: ${seed}`).toBeDefined();
      expect(found!.ipa.startsWith('/') && found!.ipa.endsWith('/')).toBe(true);
      expect(found!.examples.length).toBeGreaterThanOrEqual(1);
    }

    const contextWord = vocabIndex.findByText('Context')!;
    expect(contextWord.generalMeaning).toBeTruthy();
    expect(contextWord.techMeaning).toBeTruthy();
    expect(contextWord.categories.length).toBeGreaterThan(1);
  });
});
