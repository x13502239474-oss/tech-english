export type DifficultyLevel = 'basic' | 'intermediate' | 'advanced';
export type EntryType = 'word' | 'phrase' | 'abbreviation';

export type CategoryId =
  | 'general-high-freq'
  | 'common-actions'
  | 'logic-expression'
  | 'state-attributes'
  | 'ai-llm'
  | 'programming-dev'
  | 'web-frontend'
  | 'backend-network'
  | 'database-data'
  | 'git-devtools'
  | 'docs-troubleshooting'
  | 'architecture-engineering';

export interface WordSense {
  pos: string;
  meaningZh: string;
  domain?: 'general' | 'tech' | 'ai' | 'programming';
}

export interface VocabExample {
  en: string;
  zh: string;
  context?: 'general' | 'tech' | 'ai';
}

export interface VocabEntry {
  id: string;
  word: string;
  letter: string;
  ipa: string;
  entryType: EntryType;
  pos: string[];
  coreMeaningZh: string;
  generalMeaning?: string;
  techMeaning?: string;
  senses?: WordSense[];
  examples: VocabExample[];
  collocations: string[];
  relatedWords: string[];
  categories: CategoryId[];
  difficulty: DifficultyLevel;
  synonyms?: string[];
  antonyms?: string[];
  fullForm?: string;
}

export interface CategoryMeta {
  id: CategoryId;
  order: string;
  nameZh: string;
  nameEn: string;
  description: string;
  icon: string;
  accentHex: string;
}
