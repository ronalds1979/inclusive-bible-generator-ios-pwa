export interface CachedChapterData {
  key: string; // `${translationKey}:${bookNr}:${chapter}`
  versionId: string;
  bookNr: number;
  chapter: number;
  verses: Record<number, string>;
  updatedAt: number;
}

const DB_NAME = 'inclusive-bible-offline-v1';
const STORE_NAME = 'chapters';

type BundledOfflineDb = Record<
  string, // translation code: NAA, WEB, RV1960
  Record<string, Record<string, Record<string, string>>>
>;

let bundledCachePromise: Promise<BundledOfflineDb | null> | null = null;
const memoryFallbackStore = new Map<string, CachedChapterData>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedChapter(
  versionId: string,
  bookNr: number,
  chapter: number,
): Promise<Record<number, string> | null> {
  const key = `${versionId.toLowerCase()}:${bookNr}:${chapter}`;
  const memHit = memoryFallbackStore.get(key);
  if (memHit) return memHit.verses;

  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const rec = req.result as CachedChapterData | undefined;
        resolve(rec?.verses ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putCachedChapter(
  versionId: string,
  bookNr: number,
  chapter: number,
  verses: Record<number, string>,
): Promise<void> {
  const normVersion = versionId.toLowerCase();
  const key = `${normVersion}:${bookNr}:${chapter}`;
  const entry: CachedChapterData = {
    key,
    versionId: normVersion,
    bookNr,
    chapter,
    verses,
    updatedAt: Date.now(),
  };
  memoryFallbackStore.set(key, entry);

  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getAllCachedChapters(): Promise<CachedChapterData[]> {
  const db = await openDb();
  if (!db) {
    return Array.from(memoryFallbackStore.values());
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        resolve((req.result as CachedChapterData[]) ?? []);
      };
      req.onerror = () => resolve(Array.from(memoryFallbackStore.values()));
    } catch {
      resolve(Array.from(memoryFallbackStore.values()));
    }
  });
}

export async function getCachedChapterCount(): Promise<number> {
  const db = await openDb();
  if (!db) return memoryFallbackStore.size;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).count();
      req.onsuccess = () => resolve(req.result ?? 0);
      req.onerror = () => resolve(memoryFallbackStore.size);
    } catch {
      resolve(memoryFallbackStore.size);
    }
  });
}

async function loadBundledOfflineBible(): Promise<BundledOfflineDb | null> {
  if (typeof fetch === 'undefined') return null;
  if (!bundledCachePromise) {
    const base = import.meta.env.BASE_URL || './';
    const normalized = base.endsWith('/') ? base : `${base}/`;
    bundledCachePromise = fetch(`${normalized}data/offline-bible.json`)
      .then((res) => (res.ok ? (res.json() as Promise<BundledOfflineDb>) : null))
      .catch(() => null);
  }
  return bundledCachePromise;
}

const VERSION_TO_BUNDLED_KEY: Record<string, string> = {
  naa: 'NAA',
  web: 'WEB',
  rv1960: 'RV1960',
};

export async function getBundledChapter(
  versionId: string,
  bookNr: number,
  chapter: number,
): Promise<Record<number, string> | null> {
  const data = await loadBundledOfflineBible();
  if (!data) return null;
  const preferredKey = VERSION_TO_BUNDLED_KEY[versionId.toLowerCase()];
  const keysToCheck = preferredKey ? [preferredKey] : [];
  const raw =
    keysToCheck
      .map((k) => data[k]?.[String(bookNr)]?.[String(chapter)])
      .find(Boolean) ?? null;

  if (!raw) return null;
  const result: Record<number, string> = {};
  for (const [k, val] of Object.entries(raw)) {
    const num = Number(k);
    if (Number.isInteger(num) && num > 0 && val) {
      result[num] = val;
    }
  }
  return Object.keys(result).length > 0 ? result : null;
}

export async function getAnyBundledChapterForLanguage(
  langPrefix: 'pt' | 'en' | 'es',
  bookNr: number,
  chapter: number,
): Promise<Record<number, string> | null> {
  const fallbackVersion =
    langPrefix === 'pt' ? 'naa' : langPrefix === 'es' ? 'rv1960' : 'web';
  return getBundledChapter(fallbackVersion, bookNr, chapter);
}
