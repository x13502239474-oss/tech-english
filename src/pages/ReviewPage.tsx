import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, Layers, List } from 'lucide-react';
import { DifficultyBadge, FavoriteButton, SpeakButton } from '../components/Badges';
import { WordRow } from '../components/WordRow';
import { useApp } from '../context/AppContext';
import { previewIntervals } from '../services/sm2';
import { vocabIndex } from '../services/vocabIndex';
import type { ReviewQuality } from '../types/user';

type QueueTab = 'due' | 'overdue' | 'wrong' | 'unfamiliar' | 'mastered';

export const ReviewPage: React.FC = () => {
  const { queues, snapshot, recordStudyRating } = useApp();
  const [activeTab, setActiveTab] = useState<QueueTab>('due');
  const [viewMode, setViewMode] = useState<'session' | 'list'>('session');
  const [revealed, setRevealed] = useState(false);

  const tabs: Array<{ id: QueueTab; label: string; count: number }> = [
    { id: 'due', label: '今日待复习', count: queues.dueToday.length + queues.overdue.length },
    { id: 'overdue', label: '逾期未复习', count: queues.overdue.length },
    { id: 'wrong', label: '错误词汇', count: queues.wrongWords.length },
    { id: 'unfamiliar', label: '不熟悉词汇', count: queues.unfamiliarWords.length },
    { id: 'mastered', label: '已掌握词汇', count: queues.masteredWords.length },
  ];

  const activeProgressList = useMemo(() => {
    switch (activeTab) {
      case 'due':
        return [...queues.overdue, ...queues.dueToday];
      case 'overdue':
        return queues.overdue;
      case 'wrong':
        return queues.wrongWords;
      case 'unfamiliar':
        return queues.unfamiliarWords;
      case 'mastered':
        return queues.masteredWords;
    }
  }, [activeTab, queues]);

  const activeEntries = useMemo(
    () =>
      activeProgressList
        .map((p) => ({
          progress: p,
          entry: vocabIndex.byId.get(p.wordId),
        }))
        .filter((x): x is { progress: typeof x.progress; entry: NonNullable<typeof x.entry> } =>
          Boolean(x.entry)
        ),
    [activeProgressList]
  );

  const currentItem = activeEntries[0] ?? null;
  const projected = currentItem ? previewIntervals(snapshot.progress[currentItem.entry.id]) : null;

  const handleRate = (quality: ReviewQuality) => {
    if (!currentItem) return;
    recordStudyRating(currentItem.entry.id, quality, false);
    setRevealed(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Header & Queue Tabs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">间隔重复复习系统（SM-2）</h2>
            <p className="text-xs text-slate-500">
              根据每次反馈动态调整复习间隔与熟练度，优先巩固逾期、错题与不熟悉词汇。
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 self-start">
            <button
              type="button"
              onClick={() => setViewMode('session')}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'session' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              卡片复习
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              队列清单
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setRevealed(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                activeTab === t.id
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                  activeTab === t.id ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Content */}
      {activeEntries.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900">当前复习队列已清空</h3>
          <p className="mt-1 text-sm text-slate-500">
            你可以前往每日学习新词，或切换其他队列继续巩固。
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link
              to="/learn"
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
            >
              去学新词
            </Link>
            <Link
              to="/practice"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              练习测试
            </Link>
          </div>
        </section>
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          {activeEntries.map(({ entry }) => (
            <WordRow key={entry.id} entry={entry} showCategories />
          ))}
        </div>
      ) : (
        currentItem &&
        projected && (
          <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
              <span>
                剩余 {activeEntries.length} 词 · 已复习 {currentItem.progress.reviewCount} 次 · EF{' '}
                {currentItem.progress.easeFactor.toFixed(2)}
              </span>
              <div className="flex items-center gap-1.5">
                <SpeakButton text={currentItem.entry.word} />
                <FavoriteButton wordId={currentItem.entry.id} />
              </div>
            </div>

            <div className="my-6 text-center">
              <div className="flex items-center justify-center gap-2">
                <DifficultyBadge level={currentItem.entry.difficulty} />
                <span className="text-xs font-semibold text-sky-700">
                  {currentItem.entry.pos.join(' ')}
                </span>
              </div>
              <h3 className="mt-2.5 text-3xl font-bold text-slate-900 sm:text-4xl">
                {currentItem.entry.word}
              </h3>
              <p className="mt-1 font-mono text-sm text-slate-500">{currentItem.entry.ipa}</p>
            </div>

            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3.5 text-sm font-semibold text-white hover:bg-navy-800"
              >
                <Eye className="h-4 w-4" />
                <span>显示释义并评分</span>
              </button>
            ) : (
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <p className="text-lg font-bold text-slate-900">
                  {currentItem.entry.coreMeaningZh}
                </p>
                {currentItem.entry.techMeaning && (
                  <p className="rounded-xl bg-sky-50/70 p-3 text-xs text-slate-700">
                    <span className="font-semibold text-sky-800">技术含义：</span>
                    {currentItem.entry.techMeaning}
                  </p>
                )}
                {currentItem.entry.examples[0] && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-sm text-slate-900">{currentItem.entry.examples[0].en}</p>
                    <p className="mt-1 text-xs text-slate-600">{currentItem.entry.examples[0].zh}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => handleRate(1)}
                    className="flex flex-col items-center rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-800 hover:bg-rose-100"
                  >
                    <span className="text-sm font-bold">不会</span>
                    <span className="mt-0.5 text-[11px] tabular-nums">{projected[1]} 天后</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate(3)}
                    className="flex flex-col items-center rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800 hover:bg-amber-100"
                  >
                    <span className="text-sm font-bold">不熟悉</span>
                    <span className="mt-0.5 text-[11px] tabular-nums">{projected[3]} 天后</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate(4)}
                    className="flex flex-col items-center rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-sky-800 hover:bg-sky-100"
                  >
                    <span className="text-sm font-bold">认识</span>
                    <span className="mt-0.5 text-[11px] tabular-nums">{projected[4]} 天后</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate(5)}
                    className="flex flex-col items-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-emerald-800 hover:bg-emerald-100"
                  >
                    <span className="text-sm font-bold">轻松掌握</span>
                    <span className="mt-0.5 text-[11px] tabular-nums">{projected[5]} 天后</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
};
