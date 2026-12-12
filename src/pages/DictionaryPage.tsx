import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { WordRow } from '../components/WordRow';
import { useApp } from '../context/AppContext';
import { ALPHABET, CATEGORIES, vocabIndex } from '../services/vocabIndex';
import type { CategoryId, DifficultyLevel } from '../types/vocab';

export const DictionaryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { snapshot } = useApp();

  const initialLetter = searchParams.get('letter')?.toUpperCase() ?? 'ALL';
  const [selectedLetter, setSelectedLetter] = useState<string>(
    ALPHABET.includes(initialLetter) ? initialLetter : 'ALL'
  );
  const [query, setQuery] = useState('');
  const [posFilter, setPosFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'fav' | 'mastered' | 'unlearned'>('all');
  const [visibleLimit, setVisibleLimit] = useState(80);

  useEffect(() => {
    const paramLetter = searchParams.get('letter')?.toUpperCase();
    if (paramLetter && ALPHABET.includes(paramLetter)) {
      setSelectedLetter(paramLetter);
      setVisibleLimit(80);
    }
  }, [searchParams]);

  const handleSelectLetter = (letter: string) => {
    setSelectedLetter(letter);
    setVisibleLimit(80);
    if (letter === 'ALL') {
      searchParams.delete('letter');
    } else {
      searchParams.set('letter', letter);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const allPosTags = useMemo(() => {
    const set = new Set<string>();
    for (const e of vocabIndex.entries) {
      for (const p of e.pos) set.add(p);
    }
    return Array.from(set).sort();
  }, []);

  const filtered = useMemo(() => {
    const base =
      selectedLetter === 'ALL'
        ? vocabIndex.entries
        : vocabIndex.byLetter.get(selectedLetter) ?? [];

    const q = query.trim().toLowerCase();
    return base.filter((e) => {
      if (posFilter !== 'all' && !e.pos.includes(posFilter)) return false;
      if (difficultyFilter !== 'all' && e.difficulty !== difficultyFilter) return false;
      if (categoryFilter !== 'all' && !e.categories.includes(categoryFilter)) return false;
      if (statusFilter === 'fav' && !snapshot.favorites[e.id]) return false;
      if (statusFilter === 'mastered' && snapshot.progress[e.id]?.status !== 'mastered') return false;
      if (statusFilter === 'unlearned' && snapshot.progress[e.id]) return false;
      if (q) {
        return (
          e.word.toLowerCase().includes(q) ||
          e.coreMeaningZh.toLowerCase().includes(q) ||
          (e.fullForm?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [
    categoryFilter,
    difficultyFilter,
    posFilter,
    query,
    selectedLetter,
    snapshot.favorites,
    snapshot.progress,
    statusFilter,
  ]);

  return (
    <div className="space-y-4">
      {/* A-Z Alphabet Index Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">A-Z 英文字母词典</h2>
            <p className="text-xs text-slate-500">
              共 {vocabIndex.total.toLocaleString()} 个唯一去重词条 · 按英文拼写严格排序 · 同步所有专业分类状态
            </p>
          </div>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
            当前匹配 {filtered.length} 词
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectLetter('ALL')}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedLetter === 'ALL'
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300'
            }`}
          >
            全部
          </button>
          {ALPHABET.map((letter) => {
            const count = vocabIndex.byLetter.get(letter)?.length ?? 0;
            const active = selectedLetter === letter;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => handleSelectLetter(letter)}
                title={`${letter} (${count})`}
                className={`min-w-8 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                  active
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-sky-50'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Multi-Filter Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(80);
              }}
              placeholder="搜索英文、中文释义或缩写..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm focus:border-sky-500 focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清空搜索"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            aria-label="按词性筛选"
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="all">全部词性</option>
            {allPosTags.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="按难度筛选"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'all')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="all">全部难度</option>
            <option value="basic">基础</option>
            <option value="intermediate">中级</option>
            <option value="advanced">进阶</option>
          </select>

          <select
            aria-label="按专业分类筛选"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryId | 'all')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="all">全部领域</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.order}. {c.nameZh}
              </option>
            ))}
          </select>

          <select
            aria-label="按学习状态筛选"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'fav' | 'mastered' | 'unlearned')
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="all">全部状态</option>
            <option value="fav">已收藏</option>
            <option value="mastered">已掌握</option>
            <option value="unlearned">未学习</option>
          </select>
        </div>
      </section>

      {/* Word List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          {selectedLetter !== 'ALL'
            ? `${selectedLetter} 字母下暂无符合当前筛选条件的词条`
            : '暂无符合当前筛选条件的词条'}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.slice(0, visibleLimit).map((entry) => (
            <WordRow
              key={entry.id}
              entry={entry}
              showCategories
              navState={{
                wordIds: filtered.map((e) => e.id),
                contextLabel: selectedLetter === 'ALL' ? 'A-Z 词典' : `字母 ${selectedLetter}`,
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
                继续加载（还有 {filtered.length - visibleLimit} 条）
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
