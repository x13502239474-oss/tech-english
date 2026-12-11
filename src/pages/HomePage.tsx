import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookA,
  BookOpen,
  ClipboardCheck,
  Flame,
  FolderKanban,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { DifficultyBadge, FavoriteButton, SpeakButton } from '../components/Badges';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../services/sm2';
import { ALPHABET, CATEGORIES, vocabIndex } from '../services/vocabIndex';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { snapshot, queues, streakDays, todayLog } = useApp();
  const [searchInput, setSearchInput] = useState('');

  const totalLearned = Object.keys(snapshot.progress).length;
  const totalMastered = queues.masteredWords.length;
  const dueCount = queues.dueToday.length + queues.overdue.length;
  const dailyGoal = snapshot.settings.dailyNewGoal;
  const todayNewDone = todayLog.newWordIds.length;
  const todayProgressPct = Math.min(100, Math.round((todayNewDone / Math.max(1, dailyGoal)) * 100));
  const totalVocabPct = Math.round((totalLearned / Math.max(1, vocabIndex.total)) * 100);

  // Deterministic daily spotlight word (cycles through basic/intermediate core entries)
  const spotlightEntry = useMemo(() => {
    const todayStr = getLocalDateStr();
    const seed = todayStr.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const pool = vocabIndex.entries.filter((e) => e.techMeaning && e.generalMeaning);
    const list = pool.length > 0 ? pool : vocabIndex.entries;
    return list[seed % list.length];
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (q) {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/search');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Hero / Today's Task Hub */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              今日学习任务
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              从实用通用英语到 AI、开发与系统架构词汇，系统建立科技英语阅读能力。
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 lg:w-80">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="查单词、中文释义或缩写..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-navy-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-navy-800"
            >
              搜索
            </button>
          </form>
        </div>

        {/* Action Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col justify-between rounded-xl border border-sky-200 bg-sky-50/60 p-4">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-sky-800">
                <span>今日新词任务</span>
                <span className="tabular-nums">
                  {todayNewDone} / {dailyGoal}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sky-100">
                <div
                  className="h-full rounded-full bg-sky-600 transition-all"
                  style={{ width: `${todayProgressPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600">
                {todayNewDone >= dailyGoal
                  ? '今日新词目标已完成，可继续加学或复习巩固。'
                  : `还差 ${dailyGoal - todayNewDone} 个新词完成今日目标`}
              </p>
            </div>
            <Link
              to="/learn"
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-sky-700"
            >
              <BookOpen className="h-4 w-4" />
              <span>开始今日学习</span>
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>今日待复习</span>
                <span className="font-semibold text-navy-900 tabular-nums">{dueCount} 词</span>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                含逾期 {queues.overdue.length} 词 · 不熟悉 {queues.unfamiliarWords.length} 词 · 错题 {queues.wrongWords.length} 词
              </p>
            </div>
            <Link
              to="/review"
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:border-sky-300 hover:bg-sky-50/40"
            >
              <TrendingUp className="h-4 w-4 text-sky-600" />
              <span>{dueCount > 0 ? `开始复习 (${dueCount})` : '查看复习队列'}</span>
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>专项测验</span>
                <span className="text-slate-500">7 种模式</span>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                支持英译中、中译英、拼写、听音、填空与技术语境辨义。
              </p>
            </div>
            <Link
              to="/practice"
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:border-sky-300 hover:bg-sky-50/40"
            >
              <ClipboardCheck className="h-4 w-4 text-sky-600" />
              <span>开始练习测试</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Key Progress Metrics + Total Bar */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>累计学习词汇</span>
            <BookOpen className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {totalLearned}
            <span className="ml-1 text-xs font-normal text-slate-400">
              / {vocabIndex.total}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>已掌握词汇</span>
            <Target className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {totalMastered}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>连续学习天数</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {streakDays}
            <span className="ml-1 text-xs font-normal text-slate-400">天</span>
          </div>
        </div>

        <Link
          to="/stats"
          className="rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-sky-300 sm:p-4"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>词库总进度</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {totalVocabPct}%
            </span>
            <span className="text-xs text-sky-600">详细统计</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-sky-600"
              style={{ width: `${totalVocabPct}%` }}
            />
          </div>
        </Link>
      </section>

      {/* Spotlight + A-Z Quick Jump */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {spotlightEntry && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                <Sparkles className="h-4 w-4" />
                今日推荐词汇
              </span>
              <div className="flex items-center gap-1.5">
                <SpeakButton text={spotlightEntry.word} />
                <FavoriteButton wordId={spotlightEntry.id} />
              </div>
            </div>
            <Link to={`/word/${spotlightEntry.id}`} className="mt-2 block group">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-xl font-bold text-slate-900 group-hover:text-sky-700">
                  {spotlightEntry.word}
                </span>
                <span className="font-mono text-xs text-slate-500">{spotlightEntry.ipa}</span>
                <DifficultyBadge level={spotlightEntry.difficulty} />
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-800">
                {spotlightEntry.coreMeaningZh}
              </p>
              {spotlightEntry.generalMeaning && (
                <p className="mt-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">通用含义：</span>
                  {spotlightEntry.generalMeaning}
                </p>
              )}
              {spotlightEntry.techMeaning && (
                <p className="mt-1 text-xs text-slate-600">
                  <span className="font-semibold text-sky-700">技术含义：</span>
                  {spotlightEntry.techMeaning}
                </p>
              )}
            </Link>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <BookA className="h-4 w-4 text-sky-600" />
              A-Z 英文字母词典快速入口
            </h3>
            <Link to="/dictionary" className="text-xs font-medium text-sky-600 hover:underline">
              打开完整词典 →
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-9 gap-1.5 sm:grid-cols-13">
            {ALPHABET.map((letter) => {
              const count = vocabIndex.byLetter.get(letter)?.length ?? 0;
              return (
                <Link
                  key={letter}
                  to={`/dictionary?letter=${letter}`}
                  title={`${letter} 开头 (${count} 词)`}
                  className="flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700"
                >
                  {letter}
                </Link>
              );
            })}
          </div>
          <p className="mt-2.5 text-xs text-slate-500">
            统一收录 {vocabIndex.total.toLocaleString()} 个去重词条，支持字母定位、中英文检索、词性与难度筛选。
          </p>
        </section>
      </div>

      {/* 12 Professional Categories Preview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <FolderKanban className="h-4 w-4 text-sky-600" />
            12 大专业分类词库
          </h3>
          <Link to="/categories" className="text-xs font-medium text-sky-600 hover:underline">
            全部 12 分类 →
          </Link>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const words = vocabIndex.byCategory.get(cat.id) ?? [];
            const mastered = words.filter(
              (w) => snapshot.progress[w.id]?.status === 'mastered'
            ).length;
            return (
              <Link
                key={cat.id}
                to={`/categories/${cat.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 transition-colors hover:border-sky-300 hover:bg-sky-50/30"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-700">
                      {cat.order}
                    </span>
                    <span className="truncate text-sm font-medium text-slate-900">
                      {cat.nameZh}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {words.length} 词 · 已掌握 {mastered}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
