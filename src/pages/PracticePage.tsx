import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Play, RotateCcw, XCircle } from 'lucide-react';
import { SpeakButton } from '../components/Badges';
import { useApp } from '../context/AppContext';
import {
  generateQuizQuestions,
  isSpellingMatch,
  type QuizMode,
  type QuizQuestion,
} from '../services/quizGenerator';
import { CATEGORIES, vocabIndex } from '../services/vocabIndex';
import type { CategoryId, VocabEntry } from '../types/vocab';

const QUIZ_MODES: Array<{ id: QuizMode; title: string; desc: string }> = [
  { id: 'en-to-zh', title: '英译中', desc: '看英文单词与音标，选择准确的中文释义' },
  { id: 'zh-to-en', title: '中译英', desc: '根据中文核心释义，选出对应的英文表达' },
  { id: 'spelling', title: '英文拼写', desc: '听发音并看中文释义，完整拼写出英文单词' },
  { id: 'listening', title: '听音辨词', desc: '播放标准英文发音，辨别对应的词汇条目' },
  { id: 'fill-blank', title: '例句填空', desc: '结合真实技术或日常例句语境，选词填空' },
  { id: 'multiple-choice', title: '四选一综合', desc: '英译中与中译英交替混测，检验反应速度' },
  { id: 'tech-context', title: '专业语境辨义', desc: '聚焦 AI / 编程 / 技术场景下的准确专业含义' },
];

export const PracticePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { snapshot, queues, recordStudyRating, recordQuizResult, speak } = useApp();

  const initialScope = searchParams.get('scope') ?? 'all';
  const [selectedMode, setSelectedMode] = useState<QuizMode>('en-to-zh');
  const [scope, setScope] = useState(initialScope);
  const [questionCount, setQuestionCount] = useState(10);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [spellingInput, setSpellingInput] = useState('');
  const [results, setResults] = useState<Array<{ question: QuizQuestion; correct: boolean }>>([]);
  const [inSession, setInSession] = useState(false);

  const scopePool = useMemo((): VocabEntry[] => {
    if (scope === 'learned') {
      return vocabIndex.entries.filter((e) => Boolean(snapshot.progress[e.id]));
    }
    if (scope === 'favorites') {
      return vocabIndex.entries.filter((e) => Boolean(snapshot.favorites[e.id]));
    }
    if (scope === 'mistakes') {
      const ids = new Set(queues.wrongWords.map((w) => w.wordId));
      return vocabIndex.entries.filter((e) => ids.has(e.id));
    }
    if (scope.startsWith('cat:')) {
      return vocabIndex.byCategory.get(scope.slice(4) as CategoryId) ?? [];
    }
    if (scope.startsWith('list:')) {
      const l = snapshot.customLists.find((x) => x.id === scope.slice(5));
      const set = new Set(l?.wordIds ?? []);
      return vocabIndex.entries.filter((e) => set.has(e.id));
    }
    return vocabIndex.entries;
  }, [queues.wrongWords, scope, snapshot.customLists, snapshot.favorites, snapshot.progress]);

  const startQuiz = (customPool?: VocabEntry[]) => {
    const poolToUse = customPool && customPool.length > 0 ? customPool : scopePool.length >= 4 ? scopePool : vocabIndex.entries;
    const generated = generateQuizQuestions(poolToUse, vocabIndex.entries, selectedMode, questionCount);
    setQuestions(generated);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setSpellingInput('');
    setResults([]);
    setInSession(true);
    if (generated[0]?.speakText && (selectedMode === 'listening' || snapshot.settings.autoPlayAudio)) {
      speak(generated[0].speakText);
    }
  };

  const currentQuestion = questions[currentIndex] ?? null;
  const isFinished = inSession && currentIndex >= questions.length && questions.length > 0;

  const submitAnswer = (answer: string) => {
    if (!currentQuestion || selectedAnswer !== null) return;
    const isCorrect =
      currentQuestion.mode === 'spelling'
        ? isSpellingMatch(answer, currentQuestion.correctAnswer)
        : answer === currentQuestion.correctAnswer;

    setSelectedAnswer(answer);
    setResults((prev) => [...prev, { question: currentQuestion, correct: isCorrect }]);
    recordQuizResult(isCorrect);
    recordStudyRating(currentQuestion.target.id, isCorrect ? 4 : 1, false);
  };

  const handleNext = () => {
    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    setSelectedAnswer(null);
    setSpellingInput('');
    const nextQ = questions[nextIdx];
    if (nextQ?.speakText && (nextQ.mode === 'listening' || snapshot.settings.autoPlayAudio)) {
      speak(nextQ.speakText);
    }
  };

  if (!inSession) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">练习测试中心</h2>
          <p className="mt-1 text-sm text-slate-600">
            题目全部基于本地真实词库自动生成，自动排除同义干扰与重复选项；答错词条会自动计入错题本。
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {QUIZ_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMode(m.id)}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  selectedMode === m.id
                    ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                    : 'border-slate-200 bg-slate-50/60 hover:border-sky-300'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">{m.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{m.desc}</p>
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="出题范围"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="all">全部词库（{vocabIndex.total} 词）</option>
                <option value="learned">已学词汇（{Object.keys(snapshot.progress).length} 词）</option>
                <option value="favorites">我的收藏（{Object.keys(snapshot.favorites).length} 词）</option>
                <option value="mistakes">错题本（{queues.wrongWords.length} 词）</option>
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
                aria-label="题目数量"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value={10}>10 题</option>
                <option value={15}>15 题</option>
                <option value={20}>20 题</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => startQuiz()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              <Play className="h-4 w-4" />
              开始测验
            </button>
          </div>
          {scope !== 'all' && scopePool.length < 4 && (
            <p className="mt-2 text-xs text-amber-700">
              提示：当前选定范围词汇不足 4 个，开始后将自动补充全词库词条生成题组。
            </p>
          )}
        </section>
      </div>
    );
  }

  if (isFinished) {
    const correctCount = results.filter((r) => r.correct).length;
    const accuracy = Math.round((correctCount / Math.max(1, results.length)) * 100);
    const wrongTargets = results.filter((r) => !r.correct).map((r) => r.question.target);

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <h2 className="text-xl font-bold text-slate-900">测验完成</h2>
          <div className="mt-3 text-4xl font-bold text-sky-600 tabular-nums">{accuracy}%</div>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            共 {results.length} 题 · 答对 {correctCount} 题 · 答错 {results.length - correctCount} 题
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {wrongTargets.length > 0 && (
              <button
                type="button"
                onClick={() => startQuiz(wrongTargets)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
              >
                <RotateCcw className="h-4 w-4" />
                重练错题 ({wrongTargets.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => startQuiz()}
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
            >
              再来一组
            </button>
            <button
              type="button"
              onClick={() => setInSession(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              切换测验模式
            </button>
          </div>
        </section>

        <section className="space-y-2">
          {results.map((r, idx) => (
            <div
              key={`${r.question.id}-${idx}`}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  {r.correct ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  )}
                  <Link
                    to={`/word/${r.question.target.id}`}
                    className="text-sm font-semibold text-slate-900 hover:text-sky-700"
                  >
                    {r.question.target.word}
                  </Link>
                  <span className="font-mono text-xs text-slate-500">
                    {r.question.target.ipa}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{r.question.explanation}</p>
              </div>
              <SpeakButton text={r.question.target.word} />
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {currentQuestion && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>
              第 {currentIndex + 1} / {questions.length} 题
            </span>
            <button
              type="button"
              onClick={() => setInSession(false)}
              className="text-slate-500 hover:text-slate-800"
            >
              退出测验
            </button>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-sky-600 transition-all"
              style={{
                width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%`,
              }}
            />
          </div>

          <div className="mt-5">
            <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {currentQuestion.promptTitle}
            </h3>
            {currentQuestion.promptSubtitle && (
              <p className="mt-1 font-mono text-xs text-slate-500">
                {currentQuestion.promptSubtitle}
              </p>
            )}
            {currentQuestion.promptHint && (
              <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                {currentQuestion.promptHint}
              </p>
            )}
            {currentQuestion.sentenceWithBlank && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-medium leading-relaxed text-slate-900">
                  {currentQuestion.sentenceWithBlank}
                </p>
                {currentQuestion.sentenceZh && (
                  <p className="mt-1.5 text-xs text-slate-600">{currentQuestion.sentenceZh}</p>
                )}
              </div>
            )}
            {currentQuestion.speakText && (
              <div className="mt-3">
                <SpeakButton text={currentQuestion.speakText} label="播放发音" />
              </div>
            )}
          </div>

          {currentQuestion.mode === 'spelling' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (spellingInput.trim()) submitAnswer(spellingInput);
              }}
              className="mt-5 space-y-3"
            >
              <input
                type="text"
                autoFocus
                disabled={selectedAnswer !== null}
                value={spellingInput}
                onChange={(e) => setSpellingInput(e.target.value)}
                placeholder="请输入英文单词或短语拼写..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-medium text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-50"
              />
              {selectedAnswer === null && (
                <button
                  type="submit"
                  className="w-full rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  提交拼写
                </button>
              )}
            </form>
          ) : (
            <div className="mt-5 space-y-2.5">
              {currentQuestion.options?.map((opt) => {
                const isSelected = selectedAnswer === opt.id;
                const isCorrectOpt = opt.id === currentQuestion.correctAnswer;
                let btnCls =
                  'border-slate-200 bg-white text-slate-800 hover:border-sky-300 hover:bg-sky-50/40';
                if (selectedAnswer !== null) {
                  if (isCorrectOpt) {
                    btnCls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                  } else if (isSelected) {
                    btnCls = 'border-rose-500 bg-rose-50 text-rose-900';
                  } else {
                    btnCls = 'border-slate-200 bg-slate-50 text-slate-400';
                  }
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={selectedAnswer !== null}
                    onClick={() => submitAnswer(opt.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${btnCls}`}
                  >
                    <div>
                      <div className="text-sm font-medium">{opt.label}</div>
                      {opt.subLabel && (
                        <div className="mt-0.5 text-xs opacity-75">{opt.subLabel}</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {selectedAnswer !== null && (
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              <div
                className={`rounded-xl p-3.5 text-xs leading-relaxed ${
                  (currentQuestion.mode === 'spelling'
                    ? isSpellingMatch(selectedAnswer, currentQuestion.correctAnswer)
                    : selectedAnswer === currentQuestion.correctAnswer)
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'bg-rose-50 text-rose-900'
                }`}
              >
                <div className="font-bold">
                  {(currentQuestion.mode === 'spelling'
                    ? isSpellingMatch(selectedAnswer, currentQuestion.correctAnswer)
                    : selectedAnswer === currentQuestion.correctAnswer)
                    ? '回答正确！'
                    : `正确答案：${currentQuestion.target.word}`}
                </div>
                <p className="mt-1">{currentQuestion.explanation}</p>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700"
              >
                {currentIndex + 1 >= questions.length ? '查看测验报告' : '下一题'}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
