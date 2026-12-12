import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { isSpellingMatch } from '../services/quizGenerator';
import type { VocabEntry } from '../types/vocab';
import { SpeakButton } from './Badges';

export interface DictationBoxProps {
  entry: VocabEntry;
  onCorrect?: () => void;
  onWrong?: () => void;
  onNext?: () => void;
  hasNext?: boolean;
  autoFocus?: boolean;
}

export const DictationBox: React.FC<DictationBoxProps> = ({
  entry,
  onCorrect,
  onWrong,
  onNext,
  hasNext = false,
  autoFocus = false,
}) => {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [hintCount, setHintCount] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInput('');
    setResult('idle');
    setHintCount(0);
    setShowAnswer(false);
    if (autoFocus) {
      // Delay slightly so mobile layout transitions settle cleanly
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [entry.id, autoFocus]);

  const nonSpaceChars = useMemo(
    () => Array.from(entry.word).filter((ch) => ch !== ' ' && ch !== '-').length,
    [entry.word]
  );

  const maskedPreview = useMemo(() => {
    let seenLetters = 0;
    return Array.from(entry.word)
      .map((ch) => {
        if (ch === ' ') return '  ';
        if (ch === '-') return '-';
        seenLetters += 1;
        if (showAnswer || result === 'correct' || seenLetters <= hintCount) {
          return ch;
        }
        return '_';
      })
      .join(' ');
  }, [entry.word, hintCount, result, showAnswer]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (result === 'correct') {
      if (hasNext && onNext) {
        onNext();
      }
      return;
    }
    if (!input.trim()) return;

    if (isSpellingMatch(input, entry.word)) {
      setResult('correct');
      onCorrect?.();
    } else {
      setResult('wrong');
      onWrong?.();
    }
  };

  const handleRetry = () => {
    setInput('');
    setResult('idle');
    window.setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleHint = () => {
    setHintCount((c) => Math.min(nonSpaceChars, c + 1));
    inputRef.current?.focus();
  };

  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
              默写拼写
            </span>
            <span className="text-xs font-medium text-sky-700">
              {entry.pos.join(' / ')}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {entry.word.length} 字符
            </span>
          </div>
          <p className="mt-2 text-lg font-bold text-slate-900">{entry.coreMeaningZh}</p>
          {entry.techMeaning && (
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              技术语境：{entry.techMeaning}
            </p>
          )}
        </div>

        <SpeakButton text={entry.word} label="听发音朗读" />
      </div>

      {/* Masked Pattern Preview */}
      <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-sm font-semibold tracking-wider text-slate-700 break-all">
            {maskedPreview}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={hintCount >= nonSpaceChars || result === 'correct' || showAnswer}
              onClick={handleHint}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50 disabled:opacity-40"
            >
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              提示字母
            </button>
            <button
              type="button"
              onClick={() => setShowAnswer((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50"
            >
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              {showAnswer ? '隐藏答案' : '显示答案'}
            </button>
          </div>
        </div>
        {showAnswer && (
          <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
            参考答案：<span className="font-semibold text-slate-900">{entry.word}</span>{' '}
            <span className="font-mono text-slate-500">{entry.ipa}</span>
          </div>
        )}
      </div>

      {/* Input & Submit */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (result !== 'idle') setResult('idle');
          }}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="根据中文释义或发音输入完整英文拼写..."
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800"
        >
          {result === 'correct' && hasNext ? '下一个词 →' : '检查拼写'}
        </button>
      </form>

      {/* Feedback Banner */}
      {result === 'correct' && (
        <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="text-xs leading-relaxed">
              <div className="font-bold">拼写正确！</div>
              <div>
                <span className="font-semibold">{entry.word}</span>{' '}
                <span className="font-mono text-emerald-700">{entry.ipa}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100/60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              再默写一遍
            </button>
            {hasNext && onNext && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <span>下一个词</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {result === 'wrong' && (
        <div className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-rose-900">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="text-xs leading-relaxed space-y-0.5">
              <div className="font-bold">拼写有误，请对照修改：</div>
              <div>
                你的输入：<span className="font-mono line-through text-rose-700">{input}</span>
              </div>
              <div>
                正确拼写：<span className="font-semibold text-slate-900">{entry.word}</span>{' '}
                <span className="font-mono text-slate-600">{entry.ipa}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1 self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100/60 sm:self-center"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重新输入
          </button>
        </div>
      )}
    </div>
  );
};
