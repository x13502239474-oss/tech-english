import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { WordRow } from '../components/WordRow';
import { searchVocabulary } from '../services/search';
import { CATEGORIES, vocabIndex } from '../services/vocabIndex';
import type { CategoryId, EntryType } from '../types/vocab';

const SUGGESTED_QUERIES = [
  'Context',
  'Training',
  'Confirm',
  'Contact',
  'Context Window',
  'RAG',
  'CORS',
  'Idempotency',
  '上下文',
  '确认',
];

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [typeFilter, setTypeFilter] = useState<EntryType | 'all'>('all');
  const [catFilter, setCatFilter] = useState<CategoryId | 'all'>('all');

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    if (paramQ !== query) {
      setQuery(paramQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val.trim()) {
      setSearchParams({ q: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const hits = useMemo(() => {
    if (!query.trim()) return [];
    return searchVocabulary(vocabIndex.entries, query, 120).filter((h) => {
      if (typeFilter !== 'all' && h.entry.entryType !== typeFilter) return false;
      if (catFilter !== 'all' && !h.entry.categories.includes(catFilter)) return false;
      return true;
    });
  }, [catFilter, query, typeFilter]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-sky-600" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="搜索英文单词、中文释义、专业短语、技术缩写（如 RAG、CORS）或拼写容错..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-11 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              aria-label="清空搜索"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            aria-label="按类型筛选"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as EntryType | 'all')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">全部词条类型</option>
            <option value="word">单词</option>
            <option value="phrase">专业短语</option>
            <option value="abbreviation">技术缩写</option>
          </select>

          <select
            aria-label="按专业分类筛选"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as CategoryId | 'all')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">全部分类</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.order}. {c.nameZh}
              </option>
            ))}
          </select>

          {query.trim() && (
            <span className="ml-auto text-xs text-slate-500 tabular-nums">
              找到 {hits.length} 条结果
            </span>
          )}
        </div>
      </section>

      {!query.trim() ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">试试搜索这些高频词条</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTED_QUERIES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleQueryChange(s)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50"
              >
                {s}
              </button>
            ))}
          </div>
        </section>
      ) : hits.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          未找到与 “{query}” 匹配的词汇，请尝试更换关键词或减少筛选限制。
        </section>
      ) : (
        <section className="space-y-2">
          {hits.map(({ entry, matchReason }) => (
            <WordRow
              key={entry.id}
              entry={entry}
              matchReason={matchReason}
              showCategories
              navState={{
                wordIds: hits.map((h) => h.entry.id),
                contextLabel: `搜索 “${query.trim()}”`,
              }}
            />
          ))}
        </section>
      )}
    </div>
  );
};
