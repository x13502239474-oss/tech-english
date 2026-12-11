import type { VocabEntry } from '../types/vocab';

export interface SearchHit {
  entry: VocabEntry;
  score: number;
  matchReason: string;
}

function levenshteinBounded(a: string, b: string, maxDist = 2): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const n = a.length;
  const m = b.length;
  let prev = Array.from({ length: m + 1 }, (_, j) => j);

  for (let i = 1; i <= n; i += 1) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= m; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr.push(val);
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    prev = curr;
  }
  return prev[m];
}

export function searchVocabulary(
  entries: VocabEntry[],
  rawQuery: string,
  limit = 80
): SearchHit[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];

  const compactQuery = query.replace(/[\s\-_]+/g, '');
  const isEnglishAscii = /^[a-z0-9\s\-_./+]+$/.test(query);
  const hits: SearchHit[] = [];

  for (const entry of entries) {
    const wordLower = entry.word.toLowerCase();
    const compactWord = wordLower.replace(/[\s\-_]+/g, '');
    const fullFormLower = entry.fullForm?.toLowerCase() ?? '';

    let score = 0;
    let matchReason = '';

    if (wordLower === query || compactWord === compactQuery) {
      score = 100;
      matchReason = entry.entryType === 'abbreviation' ? '缩写精确匹配' : '词头精确匹配';
    } else if (wordLower.startsWith(query) || compactWord.startsWith(compactQuery)) {
      score = 88;
      matchReason = '前缀匹配';
    } else if (fullFormLower && fullFormLower.includes(query)) {
      score = 82;
      matchReason = '缩写全称匹配';
    } else if (wordLower.includes(query)) {
      score = 72;
      matchReason = '英文包含匹配';
    } else if (entry.coreMeaningZh.toLowerCase().includes(query)) {
      score = 68;
      matchReason = '中文核心释义';
    } else if (
      (entry.techMeaning && entry.techMeaning.toLowerCase().includes(query)) ||
      (entry.generalMeaning && entry.generalMeaning.toLowerCase().includes(query)) ||
      entry.senses?.some((s) => s.meaningZh.toLowerCase().includes(query))
    ) {
      score = 58;
      matchReason = '专业/多义释义';
    } else if (entry.collocations.some((c) => c.toLowerCase().includes(query))) {
      score = 50;
      matchReason = '常见搭配';
    } else if (
      entry.relatedWords.some((r) => r.toLowerCase().includes(query)) ||
      entry.synonyms?.some((s) => s.toLowerCase().includes(query))
    ) {
      score = 44;
      matchReason = '相关词汇';
    } else if (isEnglishAscii && compactQuery.length >= 4) {
      const dist = levenshteinBounded(compactQuery, compactWord, 2);
      if (dist <= 2 && Math.abs(compactQuery.length - compactWord.length) <= 2) {
        score = dist === 1 ? 38 : 30;
        matchReason = '模糊拼写匹配';
      }
    }

    if (score > 0) {
      hits.push({ entry, score, matchReason });
    }
  }

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.entry.word.length - b.entry.word.length || a.entry.word.localeCompare(b.entry.word);
  });

  return hits.slice(0, limit);
}
