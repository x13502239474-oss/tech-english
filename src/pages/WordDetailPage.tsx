import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Check,
  Edit3,
  Eye,
  FolderPlus,
  Layers,
  PenLine,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  DifficultyBadge,
  EntryTypeBadge,
  FavoriteButton,
  SpeakButton,
  StatusBadge,
} from '../components/Badges';
import { DictationBox } from '../components/DictationBox';
import type { WordNavState } from '../components/WordRow';
import { useApp } from '../context/AppContext';
import { CATEGORY_BY_ID, vocabIndex } from '../services/vocabIndex';
import type { WordStatus } from '../types/user';

const ALL_WORD_IDS = vocabIndex.entries.map((e) => e.id);

export const WordDetailPage: React.FC = () => {
  const { wordId } = useParams<{ wordId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    snapshot,
    setWordStatus,
    saveNotebookEntry,
    removeNotebookEntry,
    createCustomList,
    toggleWordInList,
    recordViewHistory,
  } = useApp();

  const entry = wordId ? vocabIndex.byId.get(wordId) : undefined;
  const progress = entry ? snapshot.progress[entry.id] : undefined;
  const status: WordStatus = progress?.status ?? 'new';
  const notebookEntry = entry ? snapshot.notebook[entry.id] : undefined;

  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [listPanelOpen, setListPanelOpen] = useState(false);
  const [newListName, setNewListName] = useState('');

  // Dictation mode preserved across prev/next flips
  const [dictationMode, setDictationMode] = useState(false);
  const [dictationRevealed, setDictationRevealed] = useState(false);

  const navState = useMemo((): WordNavState => {
    const incoming = location.state as WordNavState | null;
    if (incoming?.wordIds && incoming.wordIds.length > 0 && wordId && incoming.wordIds.includes(wordId)) {
      return incoming;
    }
    return { wordIds: ALL_WORD_IDS, contextLabel: 'A-Z 全词库' };
  }, [location.state, wordId]);

  const currentIdx = entry ? navState.wordIds.indexOf(entry.id) : -1;
  const prevId = currentIdx > 0 ? navState.wordIds[currentIdx - 1] : undefined;
  const nextId =
    currentIdx >= 0 && currentIdx < navState.wordIds.length - 1
      ? navState.wordIds[currentIdx + 1]
      : undefined;
  const prevEntry = prevId ? vocabIndex.byId.get(prevId) : undefined;
  const nextEntry = nextId ? vocabIndex.byId.get(nextId) : undefined;

  const goToWord = useCallback(
    (targetId: string | undefined) => {
      if (!targetId) return;
      navigate(`/word/${targetId}`, { state: navState, replace: true });
    },
    [navigate, navState]
  );

  useEffect(() => {
    if (entry) {
      recordViewHistory(entry.id);
      setNoteText(snapshot.notebook[entry.id]?.note ?? '');
      setNoteOpen(false);
      setListPanelOpen(false);
      setDictationRevealed(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.id]);

  // Desktop ArrowLeft / ArrowRight flipping when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && prevId) {
        e.preventDefault();
        goToWord(prevId);
      } else if (e.key === 'ArrowRight' && nextId) {
        e.preventDefault();
        goToWord(nextId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToWord, nextId, prevId]);

  if (!entry) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-slate-900">未找到该词汇记录</p>
        <Link
          to="/dictionary"
          className="mt-4 inline-block rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white"
        >
          返回 A-Z 词典
        </Link>
      </div>
    );
  }

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    saveNotebookEntry(entry.id, noteText);
    setNoteOpen(false);
  };

  const handleCreateAndAddList = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    const created = createCustomList(trimmed);
    toggleWordInList(created.id, entry.id);
    setNewListName('');
  };

  const hideAnswerDetails = dictationMode && !dictationRevealed;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top Context Bar: Prev / Next + Dictation Mode Toggle */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
          <span className="font-semibold text-slate-800">
            {navState.contextLabel ?? '词典学习'}
          </span>
          {currentIdx >= 0 && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
              第 {currentIdx + 1} / {navState.wordIds.length} 词
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDictationMode((v) => !v);
              setDictationRevealed(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              dictationMode
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-sky-50'
            }`}
          >
            {dictationMode ? (
              <>
                <BookOpen className="h-3.5 w-3.5" />
                <span>返回认读详情</span>
              </>
            ) : (
              <>
                <PenLine className="h-3.5 w-3.5 text-sky-600" />
                <span>默写模式</span>
              </>
            )}
          </button>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={!prevId}
              onClick={() => goToWord(prevId)}
              aria-label="上一个词"
              title="上一个词（←）"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:border-sky-300 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">上一词</span>
            </button>
            <button
              type="button"
              disabled={!nextId}
              onClick={() => goToWord(nextId)}
              aria-label="下一个词"
              title="下一个词（→）"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:border-sky-300 disabled:opacity-40"
            >
              <span className="hidden sm:inline">下一词</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Header Card (or Focused Dictation Box) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        {dictationMode ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <DifficultyBadge level={entry.difficulty} />
                <EntryTypeBadge type={entry.entryType} />
                <StatusBadge status={status} />
              </div>
              <div className="flex items-center gap-2">
                <FavoriteButton wordId={entry.id} showLabel />
                <button
                  type="button"
                  onClick={() => setDictationRevealed((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5 text-slate-500" />
                  <span>{dictationRevealed ? '隐藏详细解析' : '查看完整解析'}</span>
                </button>
              </div>
            </div>

            <DictationBox
              entry={entry}
              onCorrect={() => setDictationRevealed(true)}
              hasNext={Boolean(nextId)}
              onNext={() => goToWord(nextId)}
              autoFocus
            />
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <DifficultyBadge level={entry.difficulty} />
                  <EntryTypeBadge type={entry.entryType} />
                  <StatusBadge status={status} />
                  <span className="text-xs font-semibold text-sky-700">
                    {entry.pos.join(' / ')}
                  </span>
                </div>

                <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl break-words">
                  {entry.word}
                </h2>

                {entry.fullForm && (
                  <p className="mt-1 text-sm font-medium text-sky-700">
                    全称：{entry.fullForm}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm text-slate-600">{entry.ipa}</span>
                  <SpeakButton text={entry.word} label="点击发音" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <FavoriteButton wordId={entry.id} showLabel />
                <button
                  type="button"
                  onClick={() => {
                    setNoteText(notebookEntry?.note ?? '');
                    setNoteOpen((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    notebookEntry
                      ? 'border-sky-300 bg-sky-50 text-sky-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Edit3 className="h-4 w-4" />
                  <span>{notebookEntry ? '编辑生词笔记' : '加入生词本'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setListPanelOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FolderPlus className="h-4 w-4 text-slate-500" />
                  <span>加入词单</span>
                </button>
              </div>
            </div>

            {/* Core Chinese Meaning */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold text-slate-500">中文核心释义</div>
              <p className="mt-1 text-lg font-semibold text-slate-900">{entry.coreMeaningZh}</p>
            </div>
          </>
        )}

        {/* Inline Notebook Editor */}
        {noteOpen && !hideAnswerDetails && (
          <form onSubmit={handleSaveNote} className="mt-4 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
            <label className="block text-xs font-semibold text-sky-900">
              个人生词本笔记（保存后同步至个人词本）
            </label>
            <textarea
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="记录你的记忆技巧、易混词对比或实际工作中的用法..."
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <div className="mt-2.5 flex items-center justify-between">
              <div>
                {notebookEntry && (
                  <button
                    type="button"
                    onClick={() => {
                      removeNotebookEntry(entry.id);
                      setNoteText('');
                      setNoteOpen(false);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    移出生词本
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setNoteOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sky-700"
                >
                  保存笔记
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Inline Custom Lists Selector */}
        {listPanelOpen && !hideAnswerDetails && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-semibold text-slate-700">添加到自定义学习列表</div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {snapshot.customLists.map((list) => {
                const included = list.wordIds.includes(entry.id);
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => toggleWordInList(list.id, entry.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      included
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                    }`}
                  >
                    {included ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                    <span>{list.name}</span>
                  </button>
                );
              })}
            </div>
            <form onSubmit={handleCreateAndAddList} className="mt-3 flex gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="新建词单名称（如：AI面试高频词）..."
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
              >
                创建并添加
              </button>
            </form>
          </div>
        )}

        {/* Mastery Status Quick Selector */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-500">学习状态：</span>
            {(
              [
                ['new', '未学'],
                ['learning', '学习中'],
                ['unfamiliar', '不熟悉'],
                ['mastered', '已掌握'],
              ] as Array<[WordStatus, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setWordStatus(entry.id, val)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  status === val
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {progress && (
            <span className="text-xs text-slate-500 tabular-nums">
              已复习 {progress.reviewCount} 次 · 下次间隔 {progress.intervalDays} 天
            </span>
          )}
        </div>
      </section>

      {/* Polysemy, Examples & Relations (Hidden while dictating before solving so answer isn't spoiled) */}
      {!hideAnswerDetails && (
        <>
          {(entry.generalMeaning || entry.techMeaning || (entry.senses && entry.senses.length > 0)) && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">多语境与专业释义</h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {entry.generalMeaning && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs font-semibold text-slate-500">普通英语语境</div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">
                      {entry.generalMeaning}
                    </p>
                  </div>
                )}
                {entry.techMeaning && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5">
                    <div className="text-xs font-semibold text-sky-800">计算机 / AI 专业语境</div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">
                      {entry.techMeaning}
                    </p>
                  </div>
                )}
              </div>

              {entry.senses && entry.senses.length > 0 && (
                <div className="mt-3 space-y-2">
                  {entry.senses.map((sense, idx) => (
                    <div
                      key={`${sense.pos}-${idx}`}
                      className="flex flex-wrap items-baseline gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-sm"
                    >
                      <span className="font-mono text-xs font-semibold text-sky-700">
                        {sense.pos}
                      </span>
                      {sense.domain && (
                        <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500 border border-slate-200">
                          {sense.domain === 'ai'
                            ? 'AI'
                            : sense.domain === 'programming'
                              ? '编程'
                              : sense.domain === 'tech'
                                ? '技术'
                                : '通用'}
                        </span>
                      )}
                      <span className="text-slate-800">{sense.meaningZh}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Examples */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">双语例句</h3>
            <div className="mt-3 space-y-3">
              {entry.examples.map((ex, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-relaxed text-slate-900">{ex.en}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{ex.zh}</p>
                  </div>
                  <SpeakButton text={ex.en} />
                </div>
              ))}
            </div>
          </section>

          {/* Collocations, Related Words, Synonyms/Antonyms & Categories */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            {entry.collocations.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  常见搭配 Collocations
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {entry.collocations.map((col) => {
                    const linked = vocabIndex.findByText(col);
                    return linked ? (
                      <Link
                        key={col}
                        to={`/word/${linked.id}`}
                        state={navState}
                        className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 hover:bg-sky-100"
                      >
                        {col}
                      </Link>
                    ) : (
                      <span
                        key={col}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                      >
                        {col}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {entry.relatedWords.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  相关词汇 Related Words
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {entry.relatedWords.map((rel) => {
                    const linked = vocabIndex.findByText(rel);
                    return linked ? (
                      <Link
                        key={rel}
                        to={`/word/${linked.id}`}
                        state={navState}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-sky-700 hover:border-sky-300 hover:bg-sky-50"
                      >
                        {rel} →
                      </Link>
                    ) : (
                      <Link
                        key={rel}
                        to={`/search?q=${encodeURIComponent(rel)}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-sky-300"
                      >
                        {rel}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {((entry.synonyms && entry.synonyms.length > 0) ||
              (entry.antonyms && entry.antonyms.length > 0)) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {entry.synonyms && entry.synonyms.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500">近义词</h4>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {entry.synonyms.map((syn) => {
                        const linked = vocabIndex.findByText(syn);
                        return linked ? (
                          <Link
                            key={syn}
                            to={`/word/${linked.id}`}
                            state={navState}
                            className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800 hover:bg-emerald-100"
                          >
                            {syn}
                          </Link>
                        ) : (
                          <span
                            key={syn}
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
                          >
                            {syn}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {entry.antonyms && entry.antonyms.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500">反义词</h4>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {entry.antonyms.map((ant) => {
                        const linked = vocabIndex.findByText(ant);
                        return linked ? (
                          <Link
                            key={ant}
                            to={`/word/${linked.id}`}
                            state={navState}
                            className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs text-rose-800 hover:bg-rose-100"
                          >
                            {ant}
                          </Link>
                        ) : (
                          <span
                            key={ant}
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
                          >
                            {ant}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Layers className="h-3.5 w-3.5" />
                所属专业分类
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {entry.categories.map((catId) => {
                  const cat = CATEGORY_BY_ID.get(catId);
                  if (!cat) return null;
                  return (
                    <Link
                      key={catId}
                      to={`/categories/${catId}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
                    >
                      <Tag className="h-3 w-3 text-sky-600" />
                      <span>{cat.order} · {cat.nameZh}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Bottom Prev / Next Word Pagination Bar */}
      <section className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5">
        <button
          type="button"
          disabled={!prevId}
          onClick={() => goToWord(prevId)}
          className="flex min-w-0 max-w-[42%] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50 disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {prevEntry
              ? dictationMode
                ? '上一个词'
                : prevEntry.word
              : '已是第一个'}
          </span>
        </button>

        <span className="shrink-0 text-xs font-medium text-slate-500 tabular-nums">
          {currentIdx >= 0 ? `${currentIdx + 1} / ${navState.wordIds.length}` : ''}
        </span>

        <button
          type="button"
          disabled={!nextId}
          onClick={() => goToWord(nextId)}
          className="flex min-w-0 max-w-[42%] items-center justify-end gap-2 rounded-xl bg-sky-600 px-3.5 py-2.5 text-right text-xs font-medium text-white hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400"
        >
          <span className="truncate">
            {nextEntry
              ? dictationMode
                ? '下一个词'
                : nextEntry.word
              : '已是最后一个'}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </section>
    </div>
  );
};
