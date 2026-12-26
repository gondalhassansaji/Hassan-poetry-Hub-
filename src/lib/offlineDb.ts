import type { PoemRecord } from '../types';

const DB_NAME = 'hassan_poetry_hub_offline_v1';
const DB_VERSION = 1;

export interface ReadingHistoryEntry {
  poetryId: string;
  title: string;
  poetName: string;
  categoryId: string;
  language: string;
  viewedAt: string;
}

export interface PendingSyncItem {
  id: string;
  type: 'favourite_add' | 'favourite_remove' | 'draft_save';
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface SavedCategorySnapshot {
  categoryId: string;
  nameUr: string;
  count: number;
  savedAt: string;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('downloadedPoetry')) {
        db.createObjectStore('downloadedPoetry', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('savedCategories')) {
        db.createObjectStore('savedCategories', { keyPath: 'categoryId' });
      }
      if (!db.objectStoreNames.contains('readingHistory')) {
        db.createObjectStore('readingHistory', { keyPath: 'poetryId' });
      }
      if (!db.objectStoreNames.contains('pendingSync')) {
        db.createObjectStore('pendingSync', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = executor(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function savePoemOffline(poem: PoemRecord): Promise<void> {
  await runTx('downloadedPoetry', 'readwrite', (store) => store.put(poem));
}

export async function saveManyPoemsOffline(poems: PoemRecord[]): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('downloadedPoetry', 'readwrite');
    const store = tx.objectStore('downloadedPoetry');
    poems.forEach((p) => store.put(p));
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function removePoemOffline(id: string): Promise<void> {
  await runTx('downloadedPoetry', 'readwrite', (store) => store.delete(id));
}

export async function getOfflinePoems(): Promise<PoemRecord[]> {
  try {
    return (await runTx('downloadedPoetry', 'readonly', (store) => store.getAll())) as PoemRecord[];
  } catch {
    return [];
  }
}

export async function saveCategoryOffline(
  categoryId: string,
  nameUr: string,
  poems: PoemRecord[],
): Promise<void> {
  await saveManyPoemsOffline(poems);
  const snap: SavedCategorySnapshot = {
    categoryId,
    nameUr,
    count: poems.length,
    savedAt: new Date().toISOString(),
  };
  await runTx('savedCategories', 'readwrite', (store) => store.put(snap));
}

export async function getSavedCategoriesOffline(): Promise<SavedCategorySnapshot[]> {
  try {
    return (await runTx('savedCategories', 'readonly', (store) => store.getAll())) as SavedCategorySnapshot[];
  } catch {
    return [];
  }
}

export async function recordReadingHistory(poem: PoemRecord): Promise<void> {
  try {
    const entry: ReadingHistoryEntry = {
      poetryId: poem.id,
      title: poem.title,
      poetName: poem.poetName,
      categoryId: poem.categoryId,
      language: String(poem.language),
      viewedAt: new Date().toISOString(),
    };
    await runTx('readingHistory', 'readwrite', (store) => store.put(entry));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export async function getReadingHistory(): Promise<ReadingHistoryEntry[]> {
  try {
    const rows = (await runTx('readingHistory', 'readonly', (store) => store.getAll())) as ReadingHistoryEntry[];
    return rows.sort((a, b) => b.viewedAt.localeCompare(a.viewedAt)).slice(0, 60);
  } catch {
    return [];
  }
}

export async function queuePendingSync(item: PendingSyncItem): Promise<void> {
  await runTx('pendingSync', 'readwrite', (store) => store.put(item));
}

export async function getPendingSyncItems(): Promise<PendingSyncItem[]> {
  try {
    return (await runTx('pendingSync', 'readonly', (store) => store.getAll())) as PendingSyncItem[];
  } catch {
    return [];
  }
}

export async function removePendingSyncItem(id: string): Promise<void> {
  await runTx('pendingSync', 'readwrite', (store) => store.delete(id));
}
