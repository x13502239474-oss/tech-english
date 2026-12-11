import React from 'react';
import { CheckCircle2, Star, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { WordStatus } from '../types/user';
import type { DifficultyLevel, EntryType } from '../types/vocab';

const DIFF_META: Record<DifficultyLevel, { label: string; cls: string }> = {
  basic: { label: '基础', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  intermediate: { label: '中级', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  advanced: { label: '进阶', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

const TYPE_META: Record<EntryType, { label: string; cls: string }> = {
  word: { label: '单词', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  phrase: { label: '短语', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  abbreviation: { label: '缩写', cls: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
};

const STATUS_META: Record<WordStatus, { label: string; cls: string }> = {
  new: { label: '未学', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
  learning: { label: '学习中', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  unfamiliar: { label: '待巩固', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  mastered: { label: '已掌握', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export const DifficultyBadge: React.FC<{ level: DifficultyLevel }> = ({ level }) => {
  const m = DIFF_META[level];
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${m.cls}`}>
      {m.label}
    </span>
  );
};

export const EntryTypeBadge: React.FC<{ type: EntryType }> = ({ type }) => {
  if (type === 'word') return null;
  const m = TYPE_META[type];
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${m.cls}`}>
      {m.label}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: WordStatus }> = ({ status }) => {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${m.cls}`}>
      {m.label}
    </span>
  );
};

export const SpeakButton: React.FC<{
  text: string;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ text, label, size = 'sm', className = '' }) => {
  const { speak, speakingText } = useApp();
  const isSpeaking = speakingText === text;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    speak(text);
  };

  if (label) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`朗读 ${text}`}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
          isSpeaking
            ? 'border-sky-500 bg-sky-50 text-sky-700'
            : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/50'
        } ${className}`}
      >
        <Volume2 className={`h-4 w-4 ${isSpeaking ? 'text-sky-600 animate-pulse' : 'text-slate-500'}`} />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`朗读 ${text}`}
      title="点击发音"
      className={`inline-flex items-center justify-center rounded-lg border transition-colors ${
        size === 'md' ? 'h-10 w-10' : 'h-9 w-9'
      } ${
        isSpeaking
          ? 'border-sky-400 bg-sky-50 text-sky-600'
          : 'border-slate-200 bg-white text-slate-500 hover:border-sky-300 hover:text-sky-600'
      } ${className}`}
    >
      <Volume2 className={`h-4 w-4 ${isSpeaking ? 'animate-pulse' : ''}`} />
    </button>
  );
};

export const FavoriteButton: React.FC<{ wordId: string; showLabel?: boolean }> = ({
  wordId,
  showLabel = false,
}) => {
  const { snapshot, toggleFavorite } = useApp();
  const isFav = Boolean(snapshot.favorites[wordId]);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(wordId);
  };

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
          isFav
            ? 'border-amber-300 bg-amber-50 text-amber-700'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
        }`}
      >
        <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`} />
        <span>{isFav ? '已收藏' : '收藏'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isFav ? '取消收藏' : '收藏单词'}
      title={isFav ? '取消收藏' : '收藏单词'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
        isFav
          ? 'border-amber-200 bg-amber-50 text-amber-500'
          : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-amber-500'
      }`}
    >
      <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
    </button>
  );
};

export const MasterToggleButton: React.FC<{ wordId: string }> = ({ wordId }) => {
  const { snapshot, setWordStatus } = useApp();
  const isMastered = snapshot.progress[wordId]?.status === 'mastered';

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWordStatus(wordId, isMastered ? 'learning' : 'mastered');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isMastered ? '取消已掌握标记' : '标记为已掌握'}
      title={isMastered ? '已掌握（点击切换）' : '标记为已掌握'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
        isMastered
          ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
          : 'border-slate-200 bg-white text-slate-400 hover:border-emerald-200 hover:text-emerald-600'
      }`}
    >
      <CheckCircle2 className="h-4 w-4" />
    </button>
  );
};
