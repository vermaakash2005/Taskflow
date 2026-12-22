import type {
  CategoryItem,
  FocusSession,
  NotificationItem,
  SavedFilter,
  TaskItem,
  UserPreferences,
} from '../types/taskflow';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PREFERENCES,
  DEFAULT_SAVED_FILTERS,
  createSeedFocusSessions,
  createSeedTasks,
} from './seedData';

const DB_NAME = 'taskflow_indexed_db';
const DB_VERSION = 1;
const PREFS_KEY = 'taskflow_prefs_v1';
const CATEGORIES_KEY = 'taskflow_categories_v1';
const INITIALIZED_KEY = 'taskflow_initialized_v1';

const STORES = {
  tasks: 'tasks',
  notifications: 'notifications',
  focusSessions: 'focusSessions',
  savedFilters: 'savedFilters',
  meta: 'meta',
} as const;

export interface LoadedWorkspaceState {
  tasks: TaskItem[];
  categories: CategoryItem[];
  notifications: NotificationItem[];
  focusSessions: FocusSession[];
  savedFilters: SavedFilter[];
  firedReminderKeys: string[];
  preferences: UserPreferences;
  storageWarning: string | null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = req.result;
      const oldVersion = event.oldVersion;
      if (oldVersion < 1) {
        if (!db.objectStoreNames.contains(STORES.tasks)) {
          db.createObjectStore(STORES.tasks, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.notifications)) {
          db.createObjectStore(STORES.notifications, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.focusSessions)) {
          db.createObjectStore(STORES.focusSessions, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.savedFilters)) {
          db.createObjectStore(STORES.savedFilters, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.meta)) {
          db.createObjectStore(STORES.meta, { keyPath: 'key' });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

async function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function replaceStoreItems<T>(
  db: IDBDatabase,
  storeName: string,
  items: T[]
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getMetaValue<T>(db: IDBDatabase, key: string): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.meta, 'readonly');
    const store = tx.objectStore(STORES.meta);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ? (req.result.value as T) : null);
    req.onerror = () => reject(req.error);
  });
}

async function setMetaValue<T>(db: IDBDatabase, key: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.meta, 'readwrite');
    const store = tx.objectStore(STORES.meta);
    store.put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadPreferencesFromLocalStorage(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      notifications: {
        ...DEFAULT_PREFERENCES.notifications,
        ...(parsed?.notifications || {}),
      },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferencesToLocalStorage(prefs: UserPreferences): boolean {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function loadCategoriesFromLocalStorage(): CategoryItem[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    if (!raw) return DEFAULT_CATEGORIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function saveCategoriesToLocalStorage(categories: CategoryItem[]): boolean {
  try {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    return true;
  } catch {
    return false;
  }
}

export async function loadWorkspaceState(): Promise<LoadedWorkspaceState> {
  const preferences = loadPreferencesFromLocalStorage();
  const categories = loadCategoriesFromLocalStorage();

  try {
    const db = await openDatabase();
    const isInitialized = localStorage.getItem(INITIALIZED_KEY) === '1';

    let tasks = await getAllFromStore<TaskItem>(db, STORES.tasks);
    let notifications = await getAllFromStore<NotificationItem>(db, STORES.notifications);
    let focusSessions = await getAllFromStore<FocusSession>(db, STORES.focusSessions);
    let savedFilters = await getAllFromStore<SavedFilter>(db, STORES.savedFilters);
    const firedReminderKeys =
      (await getMetaValue<string[]>(db, 'firedReminderKeys')) || [];

    if (!isInitialized && tasks.length === 0) {
      tasks = createSeedTasks();
      focusSessions = createSeedFocusSessions();
      savedFilters = DEFAULT_SAVED_FILTERS;
      await replaceStoreItems(db, STORES.tasks, tasks);
      await replaceStoreItems(db, STORES.focusSessions, focusSessions);
      await replaceStoreItems(db, STORES.savedFilters, savedFilters);
      localStorage.setItem(INITIALIZED_KEY, '1');
      saveCategoriesToLocalStorage(categories);
      savePreferencesToLocalStorage(preferences);
    }

    db.close();

    return {
      tasks: tasks.sort((a, b) => a.order - b.order),
      categories,
      notifications: notifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      focusSessions: focusSessions.sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
      savedFilters,
      firedReminderKeys,
      preferences,
      storageWarning: null,
    };
  } catch (err) {
    const msg =
      err instanceof Error
        ? `Local IndexedDB storage unavailable (${err.message}). Changes will remain in memory for this session.`
        : 'Local IndexedDB storage unavailable. Running in session-only mode.';

    return {
      tasks: createSeedTasks(),
      categories,
      notifications: [],
      focusSessions: createSeedFocusSessions(),
      savedFilters: DEFAULT_SAVED_FILTERS,
      firedReminderKeys: [],
      preferences,
      storageWarning: msg,
    };
  }
}

export async function persistTasks(tasks: TaskItem[]): Promise<string | null> {
  try {
    const db = await openDatabase();
    await replaceStoreItems(db, STORES.tasks, tasks);
    localStorage.setItem(INITIALIZED_KEY, '1');
    db.close();
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Failed to save tasks to IndexedDB.';
  }
}

export async function persistNotifications(notifications: NotificationItem[]): Promise<void> {
  try {
    const db = await openDatabase();
    await replaceStoreItems(db, STORES.notifications, notifications.slice(0, 100));
    db.close();
  } catch {
    // Graceful no-op in memory fallback
  }
}

export async function persistFocusSessions(sessions: FocusSession[]): Promise<void> {
  try {
    const db = await openDatabase();
    await replaceStoreItems(db, STORES.focusSessions, sessions.slice(0, 200));
    db.close();
  } catch {
    // Graceful no-op
  }
}

export async function persistSavedFilters(filters: SavedFilter[]): Promise<void> {
  try {
    const db = await openDatabase();
    await replaceStoreItems(db, STORES.savedFilters, filters);
    db.close();
  } catch {
    // Graceful no-op
  }
}

export async function persistFiredReminderKeys(keys: string[]): Promise<void> {
  try {
    const db = await openDatabase();
    await setMetaValue(db, 'firedReminderKeys', keys.slice(-500));
    db.close();
  } catch {
    // Graceful no-op
  }
}

export async function clearAllWorkspaceData(): Promise<void> {
  try {
    const db = await openDatabase();
    await replaceStoreItems(db, STORES.tasks, []);
    await replaceStoreItems(db, STORES.notifications, []);
    await replaceStoreItems(db, STORES.focusSessions, []);
    await replaceStoreItems(db, STORES.savedFilters, []);
    await setMetaValue(db, 'firedReminderKeys', []);
    db.close();
  } catch {
    // Ignore
  }
}
