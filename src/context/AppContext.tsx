import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildBackupPayload,
  DEFAULT_SETTINGS,
  EMPTY_SNAPSHOT,
  loadSnapshot,
  mergeSnapshots,
  saveFullSnapshot,
  validateBackupPayload,
} from '../db/storage';
import {
  calculateNextReview,
  classifyReviewQueues,
  computeStreak,
  getLocalDateStr,
  type ReviewQueues,
} from '../services/sm2';
import { speechService, type SpeechResult } from '../services/speech';
import { vocabIndex } from '../services/vocabIndex';
import type {
  BackupPayload,
  CustomList,
  DailyLog,
  HistoryEntry,
  ReviewQuality,
  UserDataSnapshot,
  UserSettings,
  WordProgress,
  WordStatus,
} from '../types/user';

interface AppContextValue {
  hydrated: boolean;
  snapshot: UserDataSnapshot;
  queues: ReviewQueues;
  streakDays: number;
  todayLog: DailyLog;
  isOnline: boolean;
  speakingText: string | null;
  speechError: string | null;
  speak: (text: string) => SpeechResult;
  stopSpeech: () => void;
  recordStudyRating: (wordId: string, quality: ReviewQuality, isNewFromDaily?: boolean) => void;
  setWordStatus: (wordId: string, status: WordStatus) => void;
  toggleFavorite: (wordId: string) => void;
  saveNotebookEntry: (wordId: string, note: string) => void;
  removeNotebookEntry: (wordId: string) => void;
  createCustomList: (name: string, description?: string) => CustomList;
  renameCustomList: (listId: string, name: string, description?: string) => void;
  deleteCustomList: (listId: string) => void;
  toggleWordInList: (listId: string, wordId: string) => void;
  recordViewHistory: (wordId: string) => void;
  recordQuizResult: (correct: boolean) => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  exportUserBackup: () => BackupPayload;
  importUserBackup: (raw: unknown, mode: 'merge' | 'replace') => { importedWords: number; lists: number };
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function emptyDailyLog(date: string): DailyLog {
  return {
    date,
    newWordIds: [],
    reviewedWordIds: [],
    quizAnswered: 0,
    quizCorrect: 0,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hydrated, setHydrated] = useState(false);
  const [snapshot, setSnapshot] = useState<UserDataSnapshot>(() => structuredClone(EMPTY_SNAPSHOT));
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    loadSnapshot().then((loaded) => {
      if (!mounted) return;
      setSnapshot(loaded);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const commitSnapshot = useCallback(
    (updater: (prev: UserDataSnapshot) => UserDataSnapshot) => {
      setSnapshot((prev) => {
        const next = updater(prev);
        void saveFullSnapshot(next);
        return next;
      });
    },
    []
  );

  const speak = useCallback(
    (text: string): SpeechResult => {
      setSpeechError(null);
      const res = speechService.speak(text, {
        accent: snapshot.settings.speechAccent,
        rate: snapshot.settings.speechRate,
        onStart: () => setSpeakingText(text),
        onEnd: () => setSpeakingText((cur) => (cur === text ? null : cur)),
        onError: () => {
          setSpeakingText(null);
          setSpeechError('当前设备暂无可用英文语音，请检查系统语音包或取消静音');
        },
      });
      if (!res.ok && res.reason) {
        setSpeechError(res.reason);
      }
      return res;
    },
    [snapshot.settings.speechAccent, snapshot.settings.speechRate]
  );

  const stopSpeech = useCallback(() => {
    speechService.stop();
    setSpeakingText(null);
  }, []);

  const recordStudyRating = useCallback(
    (wordId: string, quality: ReviewQuality, isNewFromDaily = false) => {
      const now = Date.now();
      const today = getLocalDateStr(new Date(now));
      commitSnapshot((prev) => {
        const existing = prev.progress[wordId];
        const updatedProgress = calculateNextReview(existing, wordId, quality, now);
        const curLog = prev.dailyLogs[today] ?? emptyDailyLog(today);
        const isActuallyNew = isNewFromDaily || !existing;

        const nextNewIds =
          isActuallyNew && !curLog.newWordIds.includes(wordId)
            ? [...curLog.newWordIds, wordId]
            : curLog.newWordIds;
        const nextRevIds =
          !isActuallyNew && !curLog.reviewedWordIds.includes(wordId)
            ? [...curLog.reviewedWordIds, wordId]
            : curLog.reviewedWordIds;

        const nextHistory: HistoryEntry[] = [
          { wordId, timestamp: now, type: 'study' as const },
          ...prev.history.filter((h) => !(h.wordId === wordId && h.type === 'study')),
        ].slice(0, 200);

        return {
          ...prev,
          progress: { ...prev.progress, [wordId]: updatedProgress },
          dailyLogs: {
            ...prev.dailyLogs,
            [today]: {
              ...curLog,
              newWordIds: nextNewIds,
              reviewedWordIds: nextRevIds,
            },
          },
          history: nextHistory,
        };
      });
    },
    [commitSnapshot]
  );

  const setWordStatus = useCallback(
    (wordId: string, status: WordStatus) => {
      const now = Date.now();
      commitSnapshot((prev) => {
        if (status === 'new') {
          const nextProg = { ...prev.progress };
          delete nextProg[wordId];
          return { ...prev, progress: nextProg };
        }
        const cur = prev.progress[wordId];
        const dayMs = 24 * 60 * 60 * 1000;
        const nextProgress: WordProgress = cur
          ? {
              ...cur,
              status,
              lastReviewedAt: now,
              nextReviewAt:
                status === 'mastered'
                  ? Math.max(cur.nextReviewAt, now + 14 * dayMs)
                  : now + dayMs,
            }
          : {
              wordId,
              status,
              repetitions: status === 'mastered' ? 2 : 1,
              intervalDays: status === 'mastered' ? 14 : 1,
              easeFactor: 2.5,
              nextReviewAt: now + (status === 'mastered' ? 14 : 1) * dayMs,
              lastReviewedAt: now,
              firstLearnedAt: now,
              reviewCount: 1,
              correctCount: status === 'mastered' ? 1 : 0,
              wrongCount: status === 'unfamiliar' ? 1 : 0,
              lastQuality: status === 'mastered' ? 5 : 3,
            };
        return {
          ...prev,
          progress: { ...prev.progress, [wordId]: nextProgress },
        };
      });
    },
    [commitSnapshot]
  );

  const toggleFavorite = useCallback(
    (wordId: string) => {
      commitSnapshot((prev) => {
        const nextFav = { ...prev.favorites };
        if (nextFav[wordId]) {
          delete nextFav[wordId];
        } else {
          nextFav[wordId] = { wordId, addedAt: Date.now() };
        }
        return { ...prev, favorites: nextFav };
      });
    },
    [commitSnapshot]
  );

  const saveNotebookEntry = useCallback(
    (wordId: string, note: string) => {
      const now = Date.now();
      commitSnapshot((prev) => {
        const existing = prev.notebook[wordId];
        return {
          ...prev,
          notebook: {
            ...prev.notebook,
            [wordId]: {
              wordId,
              note: note.trim(),
              addedAt: existing?.addedAt ?? now,
              updatedAt: now,
            },
          },
        };
      });
    },
    [commitSnapshot]
  );

  const removeNotebookEntry = useCallback(
    (wordId: string) => {
      commitSnapshot((prev) => {
        const next = { ...prev.notebook };
        delete next[wordId];
        return { ...prev, notebook: next };
      });
    },
    [commitSnapshot]
  );

  const createCustomList = useCallback(
    (name: string, description = ''): CustomList => {
      const now = Date.now();
      const newList: CustomList = {
        id: `list-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        description: description.trim(),
        wordIds: [],
        createdAt: now,
        updatedAt: now,
      };
      commitSnapshot((prev) => ({
        ...prev,
        customLists: [newList, ...prev.customLists],
      }));
      return newList;
    },
    [commitSnapshot]
  );

  const renameCustomList = useCallback(
    (listId: string, name: string, description = '') => {
      commitSnapshot((prev) => ({
        ...prev,
        customLists: prev.customLists.map((l) =>
          l.id === listId
            ? { ...l, name: name.trim(), description: description.trim(), updatedAt: Date.now() }
            : l
        ),
      }));
    },
    [commitSnapshot]
  );

  const deleteCustomList = useCallback(
    (listId: string) => {
      commitSnapshot((prev) => ({
        ...prev,
        customLists: prev.customLists.filter((l) => l.id !== listId),
      }));
    },
    [commitSnapshot]
  );

  const toggleWordInList = useCallback(
    (listId: string, wordId: string) => {
      commitSnapshot((prev) => ({
        ...prev,
        customLists: prev.customLists.map((l) => {
          if (l.id !== listId) return l;
          const exists = l.wordIds.includes(wordId);
          return {
            ...l,
            wordIds: exists
              ? l.wordIds.filter((id) => id !== wordId)
              : [wordId, ...l.wordIds],
            updatedAt: Date.now(),
          };
        }),
      }));
    },
    [commitSnapshot]
  );

  const recordViewHistory = useCallback(
    (wordId: string) => {
      if (!vocabIndex.byId.has(wordId)) return;
      const now = Date.now();
      commitSnapshot((prev) => {
        const nextHistory: HistoryEntry[] = [
          { wordId, timestamp: now, type: 'view' as const },
          ...prev.history.filter((h) => !(h.wordId === wordId && h.type === 'view')),
        ].slice(0, 200);
        return { ...prev, history: nextHistory };
      });
    },
    [commitSnapshot]
  );

  const recordQuizResult = useCallback(
    (correct: boolean) => {
      const today = getLocalDateStr();
      commitSnapshot((prev) => {
        const cur = prev.dailyLogs[today] ?? emptyDailyLog(today);
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [today]: {
              ...cur,
              quizAnswered: cur.quizAnswered + 1,
              quizCorrect: cur.quizCorrect + (correct ? 1 : 0),
            },
          },
        };
      });
    },
    [commitSnapshot]
  );

  const updateSettings = useCallback(
    (partial: Partial<UserSettings>) => {
      commitSnapshot((prev) => ({
        ...prev,
        settings: { ...DEFAULT_SETTINGS, ...prev.settings, ...partial },
      }));
    },
    [commitSnapshot]
  );

  const exportUserBackup = useCallback(
    () => buildBackupPayload(snapshot),
    [snapshot]
  );

  const importUserBackup = useCallback(
    (raw: unknown, mode: 'merge' | 'replace') => {
      const validated = validateBackupPayload(raw);
      const nextSnap =
        mode === 'merge' ? mergeSnapshots(snapshot, validated.data) : validated.data;
      commitSnapshot(() => nextSnap);
      return {
        importedWords: Object.keys(validated.data.progress).length,
        lists: validated.data.customLists.length,
      };
    },
    [commitSnapshot, snapshot]
  );

  const resetAllData = useCallback(() => {
    commitSnapshot(() => structuredClone(EMPTY_SNAPSHOT));
  }, [commitSnapshot]);

  const queues = useMemo(
    () => classifyReviewQueues(snapshot.progress),
    [snapshot.progress]
  );

  const todayStr = getLocalDateStr();
  const todayLog = useMemo(
    () => snapshot.dailyLogs[todayStr] ?? emptyDailyLog(todayStr),
    [snapshot.dailyLogs, todayStr]
  );

  const streakDays = useMemo(
    () => computeStreak(snapshot.dailyLogs, todayStr),
    [snapshot.dailyLogs, todayStr]
  );

  const value: AppContextValue = {
    hydrated,
    snapshot,
    queues,
    streakDays,
    todayLog,
    isOnline,
    speakingText,
    speechError,
    speak,
    stopSpeech,
    recordStudyRating,
    setWordStatus,
    toggleFavorite,
    saveNotebookEntry,
    removeNotebookEntry,
    createCustomList,
    renameCustomList,
    deleteCustomList,
    toggleWordInList,
    recordViewHistory,
    recordQuizResult,
    updateSettings,
    exportUserBackup,
    importUserBackup,
    resetAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
