// Storage layer using IndexedDB with localStorage fallback

import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { UserState } from './types';
import { initializeUserState } from './scheduler';

interface SpellingDB extends DBSchema {
  userState: {
    key: string;
    value: UserState;
  };
}

const DB_NAME = 'spelling-tutor-db';
const DB_VERSION = 1;
const STORE_NAME = 'userState';
const STATE_KEY = 'current';

let dbInstance: IDBPDatabase<SpellingDB> | null = null;

/**
 * Initialize IndexedDB
 */
async function initDB(): Promise<IDBPDatabase<SpellingDB>> {
  if (dbInstance) return dbInstance;

  try {
    dbInstance = await openDB<SpellingDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
    return dbInstance;
  } catch (error) {
    console.error('Failed to initialize IndexedDB:', error);
    throw error;
  }
}

/**
 * Get user state from IndexedDB
 */
export async function getState(): Promise<UserState> {
  try {
    const db = await initDB();
    const state = await db.get(STORE_NAME, STATE_KEY);

    if (state) {
      return state;
    }

    // No state found, initialize
    const initialState = initializeUserState();
    await saveState(initialState);
    return initialState;
  } catch (error) {
    console.error('Failed to get state from IndexedDB, falling back to localStorage:', error);
    return getStateFromLocalStorage();
  }
}

/**
 * Save user state to IndexedDB
 */
export async function saveState(state: UserState): Promise<void> {
  try {
    const db = await initDB();
    await db.put(STORE_NAME, state, STATE_KEY);

    // Also save to localStorage as backup
    saveStateToLocalStorage(state);
  } catch (error) {
    console.error('Failed to save state to IndexedDB, falling back to localStorage:', error);
    saveStateToLocalStorage(state);
  }
}

/**
 * Reset user state
 */
export async function resetState(): Promise<void> {
  const initialState = initializeUserState();
  await saveState(initialState);
}

/**
 * Fallback: Get state from localStorage
 */
function getStateFromLocalStorage(): UserState {
  try {
    const stored = localStorage.getItem('spelling-tutor-state');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to parse state from localStorage:', error);
  }

  const initialState = initializeUserState();
  saveStateToLocalStorage(initialState);
  return initialState;
}

/**
 * Fallback: Save state to localStorage
 */
function saveStateToLocalStorage(state: UserState): void {
  try {
    localStorage.setItem('spelling-tutor-state', JSON.stringify(state));
  } catch (error) {
    console.error('Failed to save state to localStorage:', error);
  }
}

/**
 * Export data for backup/analysis
 */
export async function exportData(): Promise<string> {
  const state = await getState();
  return JSON.stringify(state, null, 2);
}

/**
 * Import data from backup
 */
export async function importData(jsonData: string): Promise<void> {
  try {
    const state = JSON.parse(jsonData) as UserState;
    await saveState(state);
  } catch (error) {
    console.error('Failed to import data:', error);
    throw new Error('Invalid data format');
  }
}
