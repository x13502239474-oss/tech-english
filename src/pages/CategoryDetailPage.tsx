import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, ClipboardCheck, Layers, List, PenLine, Search } from 'lucide-react';
import {
  DifficultyBadge,
  EntryTypeBadge,
  FavoriteButton,
  MasterToggleButton,
  SpeakButton,
} from '../components/Badges';
import { DictationBox } from '../components/DictationBox';
import { WordRow } from '../components/WordRow';
import { useApp } from '../context/AppContext';
import { CATEGORY_BY_ID, vocabIndex } from '../services/vocabIndex';
import type { CategoryId, DifficultyLevel, EntryType } from '../types/vocab';

const DIFF_ORDER: Record<DifficultyLevel, number> = {
  basic: 0,
  intermediate: 1,
  advanced: 2,
};

export const CategoryDetailPage: React.FC = () => {
  const { categoryId } = useParams<{ categoryId: string }>();
  const { snapshot } = useApp();

  const category = CATEGORY_BY_ID.get(categoryId as CategoryId);
  const allCategoryWords = useMemo(
    () => (category ? vocabIndex.byCategory.get(category.id) ?? [] : []),
    [category]
  );

  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [entryType, setEntryType] = useState<EntryType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'az' | 'za' | 'diff'>('az');
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');
  const [visibleLimit, setVisibleLimit] = useState(80);

  // Study card deck state
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [cardStudyMode, setCardStudyMode] = useState<'read' | 'dictation'>('read');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allCategoryWords.filter((e) => {
      if (difficulty !== 'all' && e.difficulty !== difficulty) return false;
      if (entryType !== 'all' && e.entryType !== entryType) return false;
      if (q) {
        return (
          e.word.toLowerCase().includes(q) ||
          e.coreMeaningZh.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'az') {
      sorted.sort((a, b) => a.word.localeCompare(b.word));
    } else if (sortBy === 'za') {
      sorted.sort((a, b) => b.word.localeCompare(a.word));
    } else {
      sorted.sort(
        (a, b) =>
          DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty] ||
          a.word.localeCompare(b.word)
      );
    }
    return sorted;
  }, [allCategoryWords, difficulty, entryType, query, sortBy]);

  if (!category) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-slate-900">未找到该专业分类</p>
        <Link
          to="/categories"
          className="mt-4 inline-block rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white"
        >
          返回分类列表
        </Link>
      </div>
    );
  }

  const masteredCount = allCategoryWords.filter(
    (w) => snapshot.progress[w.id]?.status === 'mastered'
  ).length;
  const currentCard = filtered[cardIndex] ?? null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (viewMode !== 'cards' || !currentCard) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && cardIndex > 0) {
        e.preventDefault();
        setCardIndex((i) => Math.max(0, i - 1));
        setRevealed(false);
      } else if (e.key === 'ArrowRight' && cardIndex < filtered.length - 1) {
        e.preventDefault();
        setCardIndex((i) => Math.min(filtered.length - 1, i + 1));
        setRevealed(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cardIndex, currentCard, filtered.length, viewMode]);

  return (
    <div className="space-y-4">
      {/* Category Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-sky-300">
                {category.order}
              </span>
              <h2 className="text-xl font-bold text-slate-900">{category.nameZh}</h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">{category.description}</p>
            <p className="mt-2 text-xs text-slate-500 tabular-nums">
              共 {allCategoryWords.length} 个词条 · 已掌握 {masteredCount} 词
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/learn?scope=cat:${category.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-700"
            >
              <BookOpen className="h-3.5 w-3.5" />
              学习本分类
            </Link>
            <Link
              to={`/practice?scope=cat:${category.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-sky-600" />
              测验本分类
            </Link>
          </div>
        </div>
      </section>

      {/* Filter & View Mode Toolbar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCardIndex(0);
              }}
              placeholder="在本分类中筛选英文或中文释义..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="按难度筛选"
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value as DifficultyLevel | 'all');
                setCardIndex(0);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700"
            >
              <option value="all">全部难度</option>
              <option value="basic">基础</option>
              <option value="intermediate">中级</option>
              <option value="advanced">进阶</option>
            </select>

            <select
              aria-label="按类型筛选"
              value={entryType}
              onChange={(e) => {
                setEntryType(e.target.value as EntryType | 'all');
                setCardIndex(0);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700"
            >
              <option value="all">全部类型</option>
              <option value="word">单词</option>
              <option value="phrase">短语</option>
              <option value="abbreviation">缩写</option>
            </select>

            <select
              aria-label="排序方式"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'az' | 'za' | 'diff')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700"
            >
              <option value="az">字母 A → Z</option>
              <option value="za">字母 Z → A</option>
              <option value="diff">按难度排序</option>
            </select>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                列表
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('cards');
                  setCardIndex(0);
                  setRevealed(false);
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'cards' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                学习卡片
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          当前筛选条件下没有匹配的词条，请尝试放宽筛选条件。
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          <div className="px-1 text-xs text-slate-500 tabular-nums">
            共 {filtered.length} 个词条
          </div>
          {filtered.slice(0, visibleLimit).map((entry) => (
            <WordRow
              key={entry.id}
              entry={entry}
              navState={{
                wordIds: filtered.map((e) => e.id),
                contextLabel: `${category.order} · ${category.nameZh}`,
              }}
            />
          ))}
          {filtered.length > visibleLimit && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 80)}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50"
              >
                加载更多（剩余 {filtered.length - visibleLimit} 词）
              </button>
            </div>
          )}
        </div>
      ) : (
        currentCard && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
              <div className="flex items-center gap-2">
                <span>
                  卡片 {cardIndex + 1} / {filtered.length}
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setCardStudyMode('read')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                      cardStudyMode === 'read' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <BookOpen className="h-3 w-3" />
                    认读
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardStudyMode('dictation');
                      setRevealed(false);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                      cardStudyMode === 'dictation' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <PenLine className="h-3 w-3" />
                    默写
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <SpeakButton text={currentCard.word} />
                <FavoriteButton wordId={currentCard.id} />
                <MasterToggleButton wordId={currentCard.id} />
              </div>
            </div>

            {cardStudyMode === 'dictation' ? (
              <div className="mt-4 space-y-4">
                <DictationBox
                  entry={currentCard}
                  onCorrect={() => setRevealed(true)}
                  hasNext={cardIndex < filtered.length - 1}
                  onNext={() => {
                    setCardIndex((i) => Math.min(filtered.length - 1, i + 1));
                    setRevealed(false);
                  }}
                  autoFocus
                />
                {revealed && currentCard.examples[0] && (
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-sm text-slate-900">{currentCard.examples[0].en}</p>
                    <p className="mt-1 text-xs text-slate-600">{currentCard.examples[0].zh}</p>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="mt-5 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <DifficultyBadge level={currentCard.difficulty} />
                    <EntryTypeBadge type={currentCard.entryType} />
                    <span className="text-xs font-medium text-sky-700">
                      {currentCard.pos.join(' ')}
                    </span>
                  </div>
                  <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    {currentCard.word}
                  </h3>
                  <p className="mt-1 font-mono text-sm text-slate-500">{currentCard.ipa}</p>
                </div>

                {!revealed ? (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="w-full rounded-xl bg-navy-900 px-5 py-3 text-sm font-medium text-white hover:bg-navy-800 sm:w-auto"
                    >
                      点击查看中文释义与例句
                    </button>
                  </div>
                ) : (
                  <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
                    <p className="text-base font-semibold text-slate-900">
                      {currentCard.coreMeaningZh}
                    </p>
                    {currentCard.generalMeaning && (
                      <p className="text-sm text-slate-600">
                        <span className="font-semibold text-slate-700">通用含义：</span>
                        {currentCard.generalMeaning}
                      </p>
                    )}
                    {currentCard.techMeaning && (
                      <p className="text-sm text-slate-600">
                        <span className="font-semibold text-sky-700">技术含义：</span>
                        {currentCard.techMeaning}
                      </p>
                    )}
                    {currentCard.examples[0] && (
                      <div className="rounded-xl bg-slate-50 p-3.5">
                        <p className="text-sm text-slate-900">{currentCard.examples[0].en}</p>
                        <p className="mt-1 text-xs text-slate-600">{currentCard.examples[0].zh}</p>
                      </div>
                    )}
                    <div className="pt-1 text-right">
                      <Link
                        to={`/word/${currentCard.id}`}
                        state={{
                          wordIds: filtered.map((e) => e.id),
                          contextLabel: `${category.order} · ${category.nameZh}`,
                        }}
                        className="text-xs font-medium text-sky-600 hover:underline"
                      >
                        查看完整词条详情 →
                      </Link>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={cardIndex === 0}
                onClick={() => {
                  setCardIndex((i) => Math.max(0, i - 1));
                  setRevealed(false);
                }}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                ← 上一个
              </button>
              <span className="text-xs text-slate-500 tabular-nums">
                {cardIndex + 1} / {filtered.length}
              </span>
              <button
                type="button"
                disabled={cardIndex >= filtered.length - 1}
                onClick={() => {
                  setCardIndex((i) => Math.min(filtered.length - 1, i + 1));
                  setRevealed(false);
                }}
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
              >
                下一个 →
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};
