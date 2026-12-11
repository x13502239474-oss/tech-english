import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  BackupPayload,
  CustomList,
  DailyLog,
  FavoriteRecord,
  HistoryEntry,
  NotebookRecord,
  UserDataSnapshot,
  UserSettings,
  WordProgress,
} from '../types/user';

const DB_NAME = 'tech-english-db';
const DB_VERSION = 1;
const FALLBACK_KEY = 'tech_english_fallback_snapshot_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  dailyNewGoal: 15,
  autoPlayAudio: false,
  speechAccent: 'en-US',
  speechRate: 0.95,
  preferredLearnScope: 'all',
};

export const EMPTY_SNAPSHOT: UserDataSnapshot = {
  progress: {},
  favorites: {},
  notebook: {},
  customLists: [],
  history: [],
  dailyLogs: {},
  settings: { ...DEFAULT_SETTINGS },
};

interface TechEnglishDB extends DBSchema {
  progress: { key: string; value: WordProgress };
  favorites: { key: string; value: FavoriteRecord };
  notebook: { key: string; value: NotebookRecord };
  customLists: { key: string; value: CustomList };
  history: { key: string; value: HistoryEntry & { key: string } };
  dailyLogs: { key: string; value: DailyLog };
  settings: { key: string; value: { key: string; value: UserSettings } };
}

let dbPromise: Promise<IDBPDatabase<TechEnglishDB>> | null = null;

async function getDb(): Promise<IDBPDatabase<TechEnglishDB> | null> {
  if (typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB<TechEnglishDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('progress')) {
          db.createObjectStore('progress', { keyPath: 'wordId' });
        }
        if (!db.objectStoreNames.contains('favorites')) {
          db.createObjectStore('favorites', { keyPath: 'wordId' });
        }
        if (!db.objectStoreNames.contains('notebook')) {
          db.createObjectStore('notebook', { keyPath: 'wordId' });
        }
        if (!db.objectStoreNames.contains('customLists')) {
          db.createObjectStore('customLists', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('history')) {
          db.createObjectStore('history', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('dailyLogs')) {
          db.createObjectStore('dailyLogs', { keyPath: 'date' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  try {
    return await dbPromise;
  } catch {
    return null;
  }
}

function readLocalFallback(): UserDataSnapshot {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return structuredClone(EMPTY_SNAPSHOT);
    const parsed = JSON.parse(raw) as Partial<UserDataSnapshot>;
    return {
      progress: parsed.progress ?? {},
      favorites: parsed.favorites ?? {},
      notebook: parsed.notebook ?? {},
      customLists: parsed.customLists ?? [],
      history: parsed.history ?? [],
      dailyLogs: parsed.dailyLogs ?? {},
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return structuredClone(EMPTY_SNAPSHOT);
  }
}

function writeLocalFallback(snapshot: UserDataSnapshot): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadSnapshot(): Promise<UserDataSnapshot> {
  const db = await getDb();
  if (!db) return readLocalFallback();

  try {
    const [progressArr, favArr, noteArr, listsArr, histArr, logsArr, settingsRec] =
      await Promise.all([
        db.getAll('progress'),
        db.getAll('favorites'),
        db.getAll('notebook'),
        db.getAll('customLists'),
        db.getAll('history'),
        db.getAll('dailyLogs'),
        db.get('settings', 'user'),
      ]);

    const progress: Record<string, WordProgress> = {};
    for (const p of progressArr) progress[p.wordId] = p;

    const favorites: Record<string, FavoriteRecord> = {};
    for (const f of favArr) favorites[f.wordId] = f;

    const notebook: Record<string, NotebookRecord> = {};
    for (const n of noteArr) notebook[n.wordId] = n;

    const dailyLogs: Record<string, DailyLog> = {};
    for (const l of logsArr) dailyLogs[l.date] = l;

    const history: HistoryEntry[] = histArr
      .map(({ wordId, timestamp, type }) => ({ wordId, timestamp, type }))
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 200);

    const customLists = [...listsArr].sort((a, b) => b.updatedAt - a.updatedAt);

    return {
      progress,
      favorites,
      notebook,
      customLists,
      history,
      dailyLogs,
      settings: { ...DEFAULT_SETTINGS, ...(settingsRec?.value ?? {}) },
    };
  } catch {
    return readLocalFallback();
  }
}

export async function saveFullSnapshot(snapshot: UserDataSnapshot): Promise<void> {
  writeLocalFallback(snapshot);
  const db = await getDb();
  if (!db) return;

  try {
    const tx = db.transaction(
      ['progress', 'favorites', 'notebook', 'customLists', 'history', 'dailyLogs', 'settings'],
      'readwrite'
    );
    await Promise.all([
      tx.objectStore('progress').clear(),
      tx.objectStore('favorites').clear(),
      tx.objectStore('notebook').clear(),
      tx.objectStore('customLists').clear(),
      tx.objectStore('history').clear(),
      tx.objectStore('dailyLogs').clear(),
      tx.objectStore('settings').clear(),
    ]);

    for (const p of Object.values(snapshot.progress)) {
      await tx.objectStore('progress').put(p);
    }
    for (const f of Object.values(snapshot.favorites)) {
      await tx.objectStore('favorites').put(f);
    }
    for (const n of Object.values(snapshot.notebook)) {
      await tx.objectStore('notebook').put(n);
    }
    for (const l of snapshot.customLists) {
      await tx.objectStore('customLists').put(l);
    }
    for (const h of snapshot.history.slice(0, 200)) {
      await tx.objectStore('history').put({
        ...h,
        key: `${h.type}:${h.wordId}:${h.timestamp}`,
      });
    }
    for (const d of Object.values(snapshot.dailyLogs)) {
      await tx.objectStore('dailyLogs').put(d);
    }
    await tx.objectStore('settings').put({ key: 'user', value: snapshot.settings });
    await tx.done;
  } catch {
    // localStorage fallback already persisted
  }
}

export function buildBackupPayload(snapshot: UserDataSnapshot): BackupPayload {
  return {
    app: 'tech-english',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: snapshot,
  };
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('备份文件不是有效的 JSON 对象');
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== 'tech-english' || obj.schemaVersion !== 1 || !obj.data) {
    throw new Error('备份文件格式不匹配，请选择 Tech English 导出的 JSON 备份');
  }
  const d = obj.data;
  return {
    app: 'tech-english',
    schemaVersion: 1,
    exportedAt: obj.exportedAt ?? new Date().toISOString(),
    data: {
      progress: d.progress ?? {},
      favorites: d.favorites ?? {},
      notebook: d.notebook ?? {},
      customLists: Array.isArray(d.customLists) ? d.customLists : [],
      history: Array.isArray(d.history) ? d.history : [],
      dailyLogs: d.dailyLogs ?? {},
      settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
    },
  };
}

export function mergeSnapshots(
  current: UserDataSnapshot,
  incoming: UserDataSnapshot
): UserDataSnapshot {
  const progress = { ...current.progress };
  for (const [id, p] of Object.entries(incoming.progress)) {
    if (!progress[id] || p.lastReviewedAt >= progress[id].lastReviewedAt) {
      progress[id] = p;
    }
  }

  const favorites = { ...current.favorites, ...incoming.favorites };

  const notebook = { ...current.notebook };
  for (const [id, n] of Object.entries(incoming.notebook)) {
    if (!notebook[id] || n.updatedAt >= notebook[id].updatedAt) {
      notebook[id] = n;
    }
  }

  const listsById = new Map<string, CustomList>();
  for (const l of current.customLists) listsById.set(l.id, l);
  for (const l of incoming.customLists) {
    const existing = listsById.get(l.id);
    if (!existing || l.updatedAt >= existing.updatedAt) {
      listsById.set(l.id, l);
    }
  }

  const dailyLogs = { ...current.dailyLogs };
  for (const [date, l] of Object.entries(incoming.dailyLogs)) {
    const existing = dailyLogs[date];
    if (!existing) {
      dailyLogs[date] = l;
    } else {
      dailyLogs[date] = {
        date,
        newWordIds: Array.from(new Set([...existing.newWordIds, ...l.newWordIds])),
        reviewedWordIds: Array.from(new Set([...existing.reviewedWordIds, ...l.reviewedWordIds])),
        quizAnswered: Math.max(existing.quizAnswered, l.quizAnswered),
        quizCorrect: Math.max(existing.quizCorrect, l.quizCorrect),
      };
    }
  }

  const historyMap = new Map<string, HistoryEntry>();
  for (const h of [...current.history, ...incoming.history]) {
    historyMap.set(`${h.type}:${h.wordId}:${h.timestamp}`, h);
  }
  const history = Array.from(historyMap.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 200);

  return {
    progress,
    favorites,
    notebook,
    customLists: Array.from(listsById.values()).sort((a, b) => b.updatedAt - a.updatedAt),
    history,
    dailyLogs,
    settings: { ...current.settings, ...incoming.settings },
  };
}
