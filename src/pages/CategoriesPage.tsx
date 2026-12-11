import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES, vocabIndex } from '../services/vocabIndex';

export const CategoriesPage: React.FC = () => {
  const { snapshot } = useApp();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="text-lg font-bold text-slate-900">12 大专业分类词库</h2>
        <p className="mt-1 text-sm text-slate-600">
          涵盖日常高频科技英语、核心动词、逻辑连接、状态词及 AI、编程、前后端、数据库、Git 与架构工程。同一个词条在不同领域均共享同一份主记录与学习进度。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((cat) => {
          const words = vocabIndex.byCategory.get(cat.id) ?? [];
          const learned = words.filter((w) => Boolean(snapshot.progress[w.id])).length;
          const mastered = words.filter(
            (w) => snapshot.progress[w.id]?.status === 'mastered'
          ).length;
          const pct = words.length > 0 ? Math.round((mastered / words.length) * 100) : 0;

          return (
            <Link
              key={cat.id}
              to={`/categories/${cat.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-300 hover:bg-sky-50/15"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-md bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-sky-300">
                    {cat.order}
                  </span>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {words.length} 词条
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-slate-900 group-hover:text-sky-700">
                  {cat.nameZh}
                </h3>
                <p className="text-xs font-medium text-slate-400">{cat.nameEn}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {cat.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>已学 {learned} · 已掌握 {mastered}</span>
                  <span className="font-semibold text-sky-700">{pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-sky-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs font-medium text-sky-600">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    进入词库学习
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
