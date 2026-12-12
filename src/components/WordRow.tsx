import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_BY_ID } from '../services/vocabIndex';
import type { VocabEntry } from '../types/vocab';
import {
  DifficultyBadge,
  EntryTypeBadge,
  FavoriteButton,
  MasterToggleButton,
  SpeakButton,
  StatusBadge,
} from './Badges';

export interface WordNavState {
  wordIds: string[];
  contextLabel?: string;
}

interface WordRowProps {
  entry: VocabEntry;
  matchReason?: string;
  showCategories?: boolean;
  notePreview?: string;
  navState?: WordNavState;
}

export const WordRow: React.FC<WordRowProps> = ({
  entry,
  matchReason,
  showCategories = false,
  notePreview,
  navState,
}) => {
  const { snapshot } = useApp();
  const status = snapshot.progress[entry.id]?.status ?? 'new';

  return (
    <div className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 transition-colors hover:border-sky-300 hover:bg-sky-50/20">
      <Link
        to={`/word/${entry.id}`}
        state={navState}
        className="min-w-0 flex-1 focus:outline-none"
      >
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="text-base font-semibold text-slate-900 group-hover:text-sky-700 break-words">
            {entry.word}
          </span>
          <span className="font-mono text-xs text-slate-500">{entry.ipa}</span>
          <span className="text-xs font-medium text-sky-700">{entry.pos.join(' ')}</span>
          <DifficultyBadge level={entry.difficulty} />
          <EntryTypeBadge type={entry.entryType} />
          {status !== 'new' && <StatusBadge status={status} />}
          {matchReason && (
            <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-medium text-sky-800">
              {matchReason}
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-sm text-slate-700">{entry.coreMeaningZh}</p>
        {notePreview && (
          <p className="mt-1 truncate text-xs text-slate-500">笔记：{notePreview}</p>
        )}
        {showCategories && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {entry.categories.slice(0, 3).map((catId) => {
              const cat = CATEGORY_BY_ID.get(catId);
              if (!cat) return null;
              return (
                <span
                  key={catId}
                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                >
                  {cat.nameZh}
                </span>
              );
            })}
          </div>
        )}
      </Link>

      <div className="flex shrink-0 items-center gap-1.5">
        <SpeakButton text={entry.word} />
        <FavoriteButton wordId={entry.id} />
        <span className="hidden sm:inline-flex">
          <MasterToggleButton wordId={entry.id} />
        </span>
        <Link
          to={`/word/${entry.id}`}
          state={navState}
          aria-label={`查看 ${entry.word} 详情`}
          className="hidden h-9 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:inline-flex"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};
