import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, RotateCcw, Sparkles } from 'lucide-react';
import {
  DifficultyBadge,
  EntryTypeBadge,
  FavoriteButton,
  SpeakButton,
} from '../components/Badges';
import { useApp } from '../context/AppContext';
import { selectDailyNewWords } from '../services/sm2';
import { CATEGORIES, vocabIndex } from '../services/vocabIndex';
import type { ReviewQuality } from '../types/user';
import type { VocabEntry } from '../types/vocab';

export const LearnPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { snapshot, todayLog, recordStudyRating, updateSettings, speak } = useApp();

  const initialScope = searchParams.get('scope') ?? snapshot.settings.preferredLearnScope ?? 'all';
  const [scope, setScope] = useState(initialScope);
  const [sessionQueue, setSessionQueue] = useState<VocabEntry[]>([]);
  const [sessionInitialized, setSessionInitialized] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  const customListWordSet = useMemo(() => {
    if (!scope.startsWith('list:')) return undefined;
    const listId = scope.slice(5);
    const list = snapshot.customLists.find((l) => l.id === listId);
    return new Set(list?.wordIds ?? []);
  }, [scope, snapshot.customLists]);

  const dailyGoal = snapshot.settings.dailyNewGoal;
  const todayNewDone = todayLog.newWordIds.length;

  const buildSession = (targetCount: number, selectedScope: string) => {
    const picked = selectDailyNewWords(
      vocabIndex.entries,
      snapshot.progress,
      todayNewDone + targetCount,
      selectedScope,
      todayLog.newWordIds,
      customListWordSet
    );
    setSessionQueue(picked);
    setRevealed(false);
    setCompletedCount(0);
    setSessionInitialized(true);
  };

  useEffect(() => {
    if (!sessionInitialized) {
      const remaining = Math.max(0, dailyGoal - todayNewDone);
      if (remaining > 0) {
        buildSession(remaining, scope);
      } else {
        setSessionInitialized(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionInitialized]);

  const currentWord = sessionQueue[0] ?? null;

  useEffect(() => {
    if (currentWord && snapshot.settings.autoPlayAudio) {
      speak(currentWord.word);
    }
  }, [currentWord?.id, snapshot.settings.autoPlayAudio, speak, currentWord]);

  const handleRate = (quality: ReviewQuality) => {
    if (!currentWord) return;
    recordStudyRating(currentWord.id, quality, true);

    setSessionQueue((prev) => {
      const [, ...rest] = prev;
      if (quality === 1) {
        // Re-queue "不会" word a few cards later inside this session
        const insertAt = Math.min(rest.length, 2);
        const copy = [...rest];
        copy.splice(insertAt, 0, currentWord);
        return copy;
      }
      return rest;
    });
    if (quality > 1) {
      setCompletedCount((c) => c + 1);
    }
    setRevealed(false);
  };

  // Keyboard shortcuts on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!currentWord) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setRevealed((v) => !v);
      } else if (e.key.toLowerCase() === 'r') {
        speak(currentWord.word);
      } else if (revealed) {
        if (e.key === '1') handleRate(1);
        else if (e.key === '2') handleRate(3);
        else if (e.key === '3') handleRate(4);
        else if (e.key === '4') handleRate(5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWord?.id, revealed]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Top Config & Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">每日新词学习</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              今日已完成 {todayNewDone} / {dailyGoal} 新词 · 本轮剩余 {sessionQueue.length} 词
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="学习范围"
              value={scope}
              onChange={(e) => {
                const val = e.target.value;
                setScope(val);
                updateSettings({ preferredLearnScope: val });
                buildSession(Math.max(1, dailyGoal - todayNewDone || 10), val);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">全词库（由易到难）</option>
              <option value="diff:basic">仅基础词汇</option>
              <option value="diff:intermediate">仅中级词汇</option>
              <option value="diff:advanced">仅进阶词汇</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={`cat:${c.id}`}>
                  分类：{c.nameZh}
                </option>
              ))}
              {snapshot.customLists.map((l) => (
                <option key={l.id} value={`list:${l.id}`}>
                  词单：{l.name}
                </option>
              ))}
            </select>

            <select
              aria-label="每日学习数量"
              value={dailyGoal}
              onChange={(e) => {
                const nextGoal = Number(e.target.value);
                updateSettings({ dailyNewGoal: nextGoal });
                const rem = Math.max(0, nextGoal - todayNewDone);
                if (rem > 0) buildSession(rem, scope);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              {[10, 15, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  每日 {n} 词
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-sky-600 transition-all"
            style={{
              width: `${Math.min(100, Math.round((todayNewDone / Math.max(1, dailyGoal)) * 100))}%`,
            }}
          />
        </div>
      </section>

      {/* Active Flashcard or Session Complete */}
      {!currentWord ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            {todayNewDone >= dailyGoal
              ? '今日新词任务已完成！'
              : '当前范围内暂无更多未学新词'}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            本轮新掌握 {completedCount} 个词汇，系统已根据遗忘曲线为你安排后续复习计划。
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => buildSession(10, scope)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-sky-700"
            >
              <Sparkles className="h-4 w-4" />
              再加学 10 个新词
            </button>
            <Link
              to="/review"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              前往复习系统
            </Link>
            <Link
              to="/practice"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              做一套小测验
            </Link>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <DifficultyBadge level={currentWord.difficulty} />
              <EntryTypeBadge type={currentWord.entryType} />
              <span className="text-xs font-semibold text-sky-700">
                {currentWord.pos.join(' ')}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <SpeakButton text={currentWord.word} />
              <FavoriteButton wordId={currentWord.id} />
            </div>
          </div>

          <div className="my-6 text-center">
            <h3 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl break-words">
              {currentWord.word}
            </h3>
            <p className="mt-1.5 font-mono text-sm text-slate-500">{currentWord.ipa}</p>
            {currentWord.fullForm && (
              <p className="mt-1 text-xs text-slate-500">{currentWord.fullForm}</p>
            )}
          </div>

          {!revealed ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3.5 text-sm font-semibold text-white hover:bg-navy-800"
              >
                <Eye className="h-4 w-4" />
                <span>查看释义与专业用法（空格键）</span>
              </button>
              <p className="text-center text-xs text-slate-400">
                先在脑海中回想词义，再点击揭晓答案
              </p>
            </div>
          ) : (
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div>
                <div className="text-xs font-semibold text-slate-500">中文核心释义</div>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {currentWord.coreMeaningZh}
                </p>
              </div>

              {(currentWord.generalMeaning || currentWord.techMeaning) && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {currentWord.generalMeaning && (
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-[11px] font-semibold text-slate-500">通用含义</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                        {currentWord.generalMeaning}
                      </p>
                    </div>
                  )}
                  {currentWord.techMeaning && (
                    <div className="rounded-xl bg-sky-50/70 p-3">
                      <div className="text-[11px] font-semibold text-sky-800">技术 / AI 含义</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                        {currentWord.techMeaning}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {currentWord.examples[0] && (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {currentWord.examples[0].en}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {currentWord.examples[0].zh}
                    </p>
                  </div>
                  <SpeakButton text={currentWord.examples[0].en} />
                </div>
              )}

              {currentWord.collocations.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-500">搭配：</span>
                  {currentWord.collocations.map((c) => (
                    <span key={c} className="rounded bg-slate-100 px-2 py-0.5">
                      {c}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <Link
                  to={`/word/${currentWord.id}`}
                  className="text-xs font-medium text-sky-600 hover:underline"
                >
                  查看完整详情 →
                </Link>
              </div>

              {/* 4-tier Rating Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => handleRate(1)}
                  className="flex flex-col items-center rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-800 hover:bg-rose-100"
                >
                  <span className="text-sm font-bold">不会</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[11px]">
                    <RotateCcw className="h-3 w-3" /> 本轮重现 · 1天后
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate(3)}
                  className="flex flex-col items-center rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800 hover:bg-amber-100"
                >
                  <span className="text-sm font-bold">不熟悉</span>
                  <span className="mt-0.5 text-[11px]">加入巩固 · 1天后</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate(4)}
                  className="flex flex-col items-center rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-sky-800 hover:bg-sky-100"
                >
                  <span className="text-sm font-bold">认识</span>
                  <span className="mt-0.5 text-[11px]">进入复习计划</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate(5)}
                  className="flex flex-col items-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-emerald-800 hover:bg-emerald-100"
                >
                  <span className="text-sm font-bold">轻松掌握</span>
                  <span className="mt-0.5 text-[11px]">4天后复习</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
