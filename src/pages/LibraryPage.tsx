import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ClipboardCheck, Plus, Trash2 } from 'lucide-react';
import { WordRow } from '../components/WordRow';
import { useApp } from '../context/AppContext';
import { vocabIndex } from '../services/vocabIndex';

type LibraryTab = 'favorites' | 'notebook' | 'mistakes' | 'lists' | 'viewed' | 'studied';

export const LibraryPage: React.FC = () => {
  const { snapshot, queues, createCustomList, deleteCustomList } = useApp();
  const [activeTab, setActiveTab] = useState<LibraryTab>('favorites');
  const [newListName, setNewListName] = useState('');
  const [newListDesc, setNewListDesc] = useState('');
  const [expandedListId, setExpandedListId] = useState<string | null>(null);

  const favoriteEntries = useMemo(
    () =>
      Object.values(snapshot.favorites)
        .sort((a, b) => b.addedAt - a.addedAt)
        .map((f) => vocabIndex.byId.get(f.wordId))
        .filter((e): e is NonNullable<typeof e> => Boolean(e)),
    [snapshot.favorites]
  );

  const notebookEntries = useMemo(
    () =>
      Object.values(snapshot.notebook)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((n) => ({ note: n.note, entry: vocabIndex.byId.get(n.wordId) }))
        .filter((x): x is { note: string; entry: NonNullable<typeof x.entry> } =>
          Boolean(x.entry)
        ),
    [snapshot.notebook]
  );

  const mistakeEntries = useMemo(
    () =>
      queues.wrongWords
        .map((p) => vocabIndex.byId.get(p.wordId))
        .filter((e): e is NonNullable<typeof e> => Boolean(e)),
    [queues.wrongWords]
  );

  const viewedEntries = useMemo(
    () =>
      snapshot.history
        .filter((h) => h.type === 'view')
        .map((h) => vocabIndex.byId.get(h.wordId))
        .filter((e): e is NonNullable<typeof e> => Boolean(e)),
    [snapshot.history]
  );

  const studiedEntries = useMemo(
    () =>
      snapshot.history
        .filter((h) => h.type === 'study')
        .map((h) => vocabIndex.byId.get(h.wordId))
        .filter((e): e is NonNullable<typeof e> => Boolean(e)),
    [snapshot.history]
  );

  const tabs: Array<{ id: LibraryTab; label: string; count: number }> = [
    { id: 'favorites', label: '收藏单词', count: favoriteEntries.length },
    { id: 'notebook', label: '个人生词本', count: notebookEntries.length },
    { id: 'mistakes', label: '错题本', count: mistakeEntries.length },
    { id: 'lists', label: '自定义词单', count: snapshot.customLists.length },
    { id: 'viewed', label: '最近浏览', count: viewedEntries.length },
    { id: 'studied', label: '最近学习', count: studiedEntries.length },
  ];

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    const created = createCustomList(newListName, newListDesc);
    setNewListName('');
    setNewListDesc('');
    setExpandedListId(created.id);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-bold text-slate-900">收藏与个人词库</h2>
        <p className="mt-1 text-xs text-slate-500">
          收藏、生词笔记、错题本、自定义词单与历史记录全部本地持久化，随时离线查看与备份。
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                activeTab === t.id
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded-full px-1.5 text-[11px] ${
                  activeTab === t.id ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </section>

      {activeTab === 'favorites' && (
        <div className="space-y-2">
          {favoriteEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              尚未收藏任何单词。在词典、分类或学习卡片中点击星标即可收藏。
            </div>
          ) : (
            favoriteEntries.map((entry) => (
              <WordRow
                key={entry.id}
                entry={entry}
                showCategories
                navState={{
                  wordIds: favoriteEntries.map((e) => e.id),
                  contextLabel: '收藏单词',
                }}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'notebook' && (
        <div className="space-y-2">
          {notebookEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              个人生词本为空。打开任意单词详情页点击“加入生词本”即可记录个人笔记。
            </div>
          ) : (
            notebookEntries.map(({ entry, note }) => (
              <WordRow
                key={entry.id}
                entry={entry}
                notePreview={note || '已加入生词本'}
                showCategories
                navState={{
                  wordIds: notebookEntries.map((x) => x.entry.id),
                  contextLabel: '个人生词本',
                }}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'mistakes' && (
        <div className="space-y-3">
          {mistakeEntries.length > 0 && (
            <div className="flex justify-end">
              <Link
                to="/practice?scope=mistakes"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700"
              >
                <ClipboardCheck className="h-4 w-4" />
                错题专项测验（{mistakeEntries.length} 词）
              </Link>
            </div>
          )}
          {mistakeEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              目前没有错题记录，继续保持！
            </div>
          ) : (
            mistakeEntries.map((entry) => (
              <WordRow
                key={entry.id}
                entry={entry}
                showCategories
                navState={{
                  wordIds: mistakeEntries.map((e) => e.id),
                  contextLabel: '错题本',
                }}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'lists' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateList}
            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
          >
            <div className="text-xs font-semibold text-slate-700">新建自定义学习词单</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="词单名称（如：AI Agent 高频词、面试核心词）"
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-500 focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={newListDesc}
                onChange={(e) => setNewListDesc(e.target.value)}
                placeholder="简短说明（可选）"
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
              >
                <Plus className="h-4 w-4" />
                创建
              </button>
            </div>
          </form>

          {snapshot.customLists.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              还没有自定义词单，在上方创建一个或从单词详情页直接添加。
            </div>
          ) : (
            snapshot.customLists.map((list) => {
              const listEntries = list.wordIds
                .map((id) => vocabIndex.byId.get(id))
                .filter((e): e is NonNullable<typeof e> => Boolean(e));
              const expanded = expandedListId === list.id;

              return (
                <div
                  key={list.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{list.name}</h3>
                      {list.description && (
                        <p className="text-xs text-slate-500">{list.description}</p>
                      )}
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        共 {listEntries.length} 词
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/learn?scope=list:${list.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        学习
                      </Link>
                      <Link
                        to={`/practice?scope=list:${list.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        测验
                      </Link>
                      <button
                        type="button"
                        onClick={() => setExpandedListId(expanded ? null : list.id)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {expanded ? '收起词条' : '展开词条'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCustomList(list.id)}
                        aria-label={`删除 ${list.name}`}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      {listEntries.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          词单暂无词条，可在任意单词详情页点击“加入词单”。
                        </p>
                      ) : (
                        listEntries.map((entry) => (
                          <WordRow
                            key={entry.id}
                            entry={entry}
                            navState={{
                              wordIds: listEntries.map((e) => e.id),
                              contextLabel: list.name,
                            }}
                          />
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'viewed' && (
        <div className="space-y-2">
          {viewedEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              暂无最近浏览记录。
            </div>
          ) : (
            viewedEntries.map((entry) => (
              <WordRow
                key={entry.id}
                entry={entry}
                showCategories
                navState={{
                  wordIds: viewedEntries.map((e) => e.id),
                  contextLabel: '最近浏览',
                }}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'studied' && (
        <div className="space-y-2">
          {studiedEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              暂无最近学习记录。
            </div>
          ) : (
            studiedEntries.map((entry) => (
              <WordRow
                key={entry.id}
                entry={entry}
                showCategories
                navState={{
                  wordIds: studiedEntries.map((e) => e.id),
                  contextLabel: '最近学习',
                }}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};
