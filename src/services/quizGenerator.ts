import type { VocabEntry } from '../types/vocab';

export type QuizMode =
  | 'en-to-zh'
  | 'zh-to-en'
  | 'spelling'
  | 'listening'
  | 'fill-blank'
  | 'multiple-choice'
  | 'tech-context';

export interface QuizOption {
  id: string;
  label: string;
  subLabel?: string;
}

export interface QuizQuestion {
  id: string;
  mode: QuizMode;
  target: VocabEntry;
  promptTitle: string;
  promptSubtitle?: string;
  promptHint?: string;
  sentenceWithBlank?: string;
  sentenceZh?: string;
  speakText?: string;
  options?: QuizOption[];
  correctAnswer: string; // option.id for choice modes, or normalized word for spelling
  explanation: string;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickDistinctDistractors(
  target: VocabEntry,
  allEntries: VocabEntry[],
  count: number,
  labelExtractor: (e: VocabEntry) => string
): VocabEntry[] {
  const targetLabel = labelExtractor(target).trim().toLowerCase();
  const targetCoreZh = target.coreMeaningZh.trim().toLowerCase();
  const synSet = new Set((target.synonyms ?? []).map((s) => s.toLowerCase()));
  const usedLabels = new Set<string>([targetLabel]);
  const usedCoreZh = new Set<string>([targetCoreZh]);

  const candidates = shuffle(
    allEntries.filter((e) => {
      if (e.id === target.id) return false;
      if (synSet.has(e.word.toLowerCase())) return false;
      const eSyn = new Set((e.synonyms ?? []).map((s) => s.toLowerCase()));
      if (eSyn.has(target.word.toLowerCase())) return false;
      return true;
    })
  );

  // Rank candidates by similarity (same entryType & overlapping category) for realistic distractors
  candidates.sort((a, b) => {
    const scoreA =
      (a.entryType === target.entryType ? 2 : 0) +
      (a.difficulty === target.difficulty ? 1 : 0) +
      (a.categories.some((c) => target.categories.includes(c)) ? 1 : 0);
    const scoreB =
      (b.entryType === target.entryType ? 2 : 0) +
      (b.difficulty === target.difficulty ? 1 : 0) +
      (b.categories.some((c) => target.categories.includes(c)) ? 1 : 0);
    return scoreB - scoreA;
  });

  const picked: VocabEntry[] = [];
  for (const cand of candidates) {
    if (picked.length >= count) break;
    const lbl = labelExtractor(cand).trim().toLowerCase();
    const core = cand.coreMeaningZh.trim().toLowerCase();
    if (!lbl || usedLabels.has(lbl) || usedCoreZh.has(core)) continue;
    usedLabels.add(lbl);
    usedCoreZh.add(core);
    picked.push(cand);
  }
  return picked;
}

function createBlankSentence(entry: VocabEntry): { en: string; zh: string } | null {
  const escaped = escapeRegExp(entry.word);
  // Match exact word or common inflections (s, es, ed, ing, d) at word boundaries
  const pattern = new RegExp(`\\b${escaped}(?:s|es|ed|ing|d)?\\b`, 'i');

  for (const ex of entry.examples) {
    if (pattern.test(ex.en)) {
      const blanked = ex.en.replace(pattern, '________');
      if (blanked !== ex.en) {
        return { en: blanked, zh: ex.zh };
      }
    }
  }
  return null;
}

export function generateQuizQuestions(
  pool: VocabEntry[],
  allEntries: VocabEntry[],
  mode: QuizMode,
  count = 10
): QuizQuestion[] {
  const safeAll = allEntries.length >= 4 ? allEntries : pool;
  if (pool.length === 0 || safeAll.length < 4) return [];

  let eligible = [...pool];
  if (mode === 'fill-blank') {
    const withBlanks = pool.filter((e) => createBlankSentence(e) !== null);
    eligible = withBlanks.length >= count ? withBlanks : safeAll.filter((e) => createBlankSentence(e) !== null);
  } else if (mode === 'tech-context') {
    const withTech = pool.filter((e) => Boolean(e.techMeaning && e.techMeaning.trim().length > 4));
    eligible = withTech.length >= count ? withTech : safeAll.filter((e) => Boolean(e.techMeaning));
  }

  const chosen = shuffle(eligible).slice(0, Math.min(count, eligible.length));
  const questions: QuizQuestion[] = [];

  chosen.forEach((target, idx) => {
    const qId = `q-${mode}-${target.id}-${idx}`;
    const baseExplanation = `${target.word} ${target.ipa} — ${target.coreMeaningZh}${
      target.techMeaning ? `（技术语境：${target.techMeaning}）` : ''
    }`;

    if (mode === 'en-to-zh') {
      const distractors = pickDistinctDistractors(target, safeAll, 3, (e) => e.coreMeaningZh);
      if (distractors.length < 3) return;
      const options = shuffle([target, ...distractors]).map((e) => ({
        id: e.id,
        label: e.coreMeaningZh,
        subLabel: e.pos.join(' '),
      }));
      questions.push({
        id: qId,
        mode,
        target,
        promptTitle: target.word,
        promptSubtitle: `${target.ipa} · ${target.pos.join(' ')}`,
        speakText: target.word,
        options,
        correctAnswer: target.id,
        explanation: baseExplanation,
      });
    } else if (mode === 'zh-to-en') {
      const distractors = pickDistinctDistractors(target, safeAll, 3, (e) => e.word);
      if (distractors.length < 3) return;
      const options = shuffle([target, ...distractors]).map((e) => ({
        id: e.id,
        label: e.word,
        subLabel: e.ipa,
      }));
      questions.push({
        id: qId,
        mode,
        target,
        promptTitle: target.coreMeaningZh,
        promptSubtitle: target.pos.join(' '),
        promptHint: target.techMeaning,
        options,
        correctAnswer: target.id,
        explanation: baseExplanation,
      });
    } else if (mode === 'spelling') {
      questions.push({
        id: qId,
        mode,
        target,
        promptTitle: target.coreMeaningZh,
        promptSubtitle: `${target.pos.join(' ')} · ${target.ipa}`,
        promptHint: `首字母提示：${target.word[0]}（共 ${target.word.length} 个字符）`,
        speakText: target.word,
        correctAnswer: target.word,
        explanation: baseExplanation,
      });
    } else if (mode === 'listening') {
      const distractors = pickDistinctDistractors(target, safeAll, 3, (e) => e.word);
      if (distractors.length < 3) return;
      const options = shuffle([target, ...distractors]).map((e) => ({
        id: e.id,
        label: e.word,
        subLabel: e.coreMeaningZh,
      }));
      questions.push({
        id: qId,
        mode,
        target,
        promptTitle: '点击播放发音，选择对应的英文词条',
        promptSubtitle: `提示：${target.pos.join(' ')}`,
        speakText: target.word,
        options,
        correctAnswer: target.id,
        explanation: baseExplanation,
      });
    } else if (mode === 'fill-blank') {
      const blank = createBlankSentence(target);
      if (!blank) return;
      const distractors = pickDistinctDistractors(target, safeAll, 3, (e) => e.word);
      if (distractors.length < 3) return;
      const options = shuffle([target, ...distractors]).map((e) => ({
        id: e.id,
        label: e.word,
        subLabel: e.pos.join(' '),
      }));
      questions.push({
        id: qId,
        mode,
        target,
        promptTitle: '根据句意选择最恰当的单词填入空白处',
        sentenceWithBlank: blank.en,
        sentenceZh: blank.zh,
        options,
        correctAnswer: target.id,
        explanation: baseExplanation,
      });
    } else if (mode === 'multiple-choice') {
      // Alternating mixed 4-choice (EN->ZH, ZH->EN, Example context)
      const useEnToZh = idx % 2 === 0;
      if (useEnToZh) {
        const distractors = pickDistinctDistractors(target, safeAll, 3, (e) => e.coreMeaningZh);
        if (distractors.length < 3) return;
        const options = shuffle([target, ...distractors]).map((e) => ({
          id: e.id,
          label: e.coreMeaningZh,
        }));
        questions.push({
          id: qId,
          mode,
          target,
          promptTitle: target.word,
          promptSubtitle: `${target.ipa} · ${target.pos.join(' ')}`,
          speakText: target.word,
          options,
          correctAnswer: target.id,
          explanation: baseExplanation,
        });
      } else {
        const distractors = pickDistinctDistractors(target, safeAll, 3, (e) => e.word);
        if (distractors.length < 3) return;
        const options = shuffle([target, ...distractors]).map((e) => ({
          id: e.id,
          label: e.word,
          subLabel: e.ipa,
        }));
        questions.push({
          id: qId,
          mode,
          target,
          promptTitle: target.coreMeaningZh,
          promptSubtitle: target.pos.join(' '),
          options,
          correctAnswer: target.id,
          explanation: baseExplanation,
        });
      }
    } else if (mode === 'tech-context') {
      const labelFn = (e: VocabEntry) => e.techMeaning?.trim() || e.coreMeaningZh;
      const distractors = pickDistinctDistractors(target, safeAll, 3, labelFn);
      if (distractors.length < 3) return;
      const options = shuffle([target, ...distractors]).map((e) => ({
        id: e.id,
        label: labelFn(e),
      }));
      questions.push({
        id: qId,
        mode,
        target,
        promptTitle: target.word,
        promptSubtitle: '在 AI / 编程 / 技术文档语境中，该词条最准确的含义是？',
        promptHint: target.generalMeaning ? `日常通用含义参考：${target.generalMeaning}` : undefined,
        speakText: target.word,
        options,
        correctAnswer: target.id,
        explanation: baseExplanation,
      });
    }
  });

  return questions;
}

export function isSpellingMatch(input: string, expected: string): boolean {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  return norm(input) === norm(expected);
}
