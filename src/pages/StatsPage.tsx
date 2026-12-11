import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Award, BarChart3, Flame, Target } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateStr } from '../services/sm2';
import { CATEGORIES, vocabIndex } from '../services/vocabIndex';

export const StatsPage: React.FC = () => {
  const { snapshot, queues, streakDays } = useApp();

  const totalLearned = Object.keys(snapshot.progress).length;
  const totalMastered = queues.masteredWords.length;
  const overallPct = Math.round((totalLearned / Math.max(1, vocabIndex.total)) * 100);
  const masteredPct = Math.round((totalMastered / Math.max(1, vocabIndex.total)) * 100);

  const quizTotals = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const log of Object.values(snapshot.dailyLogs)) {
      answered += log.quizAnswered;
      correct += log.quizCorrect;
    }
    return {
      answered,
      correct,
      accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    };
  }, [snapshot.dailyLogs]);

  const last14Days = useMemo(() => {
    const days: Array<{ date: string; label: string; count: number }> = [];
    const today = new Date();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = getLocalDateStr(d);
      const log = snapshot.dailyLogs[dateStr];
      const count = log ? log.newWordIds.length + log.reviewedWordIds.length : 0;
      days.push({
        date: dateStr,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        count,
      });
    }
    return days;
  }, [snapshot.dailyLogs]);

  const maxDayCount = Math.max(5, ...last14Days.map((d) => d.count));

  const difficultyStats = useMemo(() => {
    const groups = {
      basic: { label: '基础词汇', total: 0, learned: 0, mastered: 0 },
      intermediate: { label: '中级词汇', total: 0, learned: 0, mastered: 0 },
      advanced: { label: '进阶术语', total: 0, learned: 0, mastered: 0 },
    };
    for (const e of vocabIndex.entries) {
      groups[e.difficulty].total += 1;
      const p = snapshot.progress[e.id];
      if (p) {
        groups[e.difficulty].learned += 1;
        if (p.status === 'mastered') groups[e.difficulty].mastered += 1;
      }
    }
    return Object.values(groups);
  }, [snapshot.progress]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Top KPI Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>已接触词汇</span>
            <BarChart3 className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {totalLearned}{' '}
            <span className="text-xs font-normal text-slate-400">({overallPct}%)</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>已掌握词汇</span>
            <Award className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {totalMastered}{' '}
            <span className="text-xs font-normal text-slate-400">({masteredPct}%)</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>连续学习</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {streakDays} <span className="text-xs font-normal text-slate-400">天</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>测验正确率</span>
            <Target className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {quizTotals.accuracy}%{' '}
            <span className="text-xs font-normal text-slate-400">
              ({quizTotals.correct}/{quizTotals.answered})
            </span>
          </div>
        </div>
      </section>

      {/* 14-Day Activity Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">近 14 天学习与复习活动量</h2>
        <div className="mt-4 overflow-x-auto">
          <svg
            viewBox="0 0 700 180"
            className="h-44 w-full min-w-[480px]"
            role="img"
            aria-label="近 14 天学习活动柱状图"
          >
            {last14Days.map((d, idx) => {
              const barH = Math.round((d.count / maxDayCount) * 120);
              const x = idx * 48 + 20;
              const y = 140 - barH;
              return (
                <g key={d.date}>
                  <rect
                    x={x}
                    y={20}
                    width={28}
                    height={120}
                    rx={6}
                    fill="#f1f5f9"
                  />
                  {barH > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={28}
                      height={barH}
                      rx={6}
                      fill="#0284c7"
                    />
                  )}
                  <text
                    x={x + 14}
                    y={y - 5}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#475569"
                  >
                    {d.count > 0 ? d.count : ''}
                  </text>
                  <text
                    x={x + 14}
                    y={162}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Difficulty Breakdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">难度层级覆盖度</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {difficultyStats.map((g) => {
            const pct = g.total > 0 ? Math.round((g.mastered / g.total) * 100) : 0;
            return (
              <div key={g.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span>{g.label}</span>
                  <span className="tabular-nums">
                    已掌握 {g.mastered} / {g.total}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-sky-600"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                  已学 {g.learned} 词 · 掌握率 {pct}%
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Per-Category Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">12 大专业分类掌握进度</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CATEGORIES.map((cat) => {
            const words = vocabIndex.byCategory.get(cat.id) ?? [];
            const mastered = words.filter(
              (w) => snapshot.progress[w.id]?.status === 'mastered'
            ).length;
            const pct = words.length > 0 ? Math.round((mastered / words.length) * 100) : 0;
            return (
              <Link
                key={cat.id}
                to={`/categories/${cat.id}`}
                className="rounded-xl border border-slate-200 p-3 hover:border-sky-300"
              >
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-900">
                    <span className="mr-1.5 font-mono text-sky-700">{cat.order}</span>
                    {cat.nameZh}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {mastered} / {words.length} ({pct}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-sky-600"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
