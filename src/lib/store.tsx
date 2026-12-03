import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { EntryType } from './data';
import { SEED } from './seed';
import { backupKey, isQuotaError, parseStored } from './storeLogic';

export type Entry = {
  id: string;
  createdAt: number;
  type: EntryType;
  dialect: string;
  region: string;
  place: string;
  text: string;
  meaning: string;
  english?: string;
  example?: string;
  audioUri?: string;
  contributor?: string;
  age?: string;
};

const KEY = 'mahaboli.entries.v1';

/** Thrown when saving is unsafe or impossible, so the UI can tell the user. */
export class StoreError extends Error {
  constructor(
    public reason: 'not-loaded' | 'load-failed' | 'quota' | 'write-failed',
    cause?: unknown,
  ) {
    super(reason);
    this.cause = cause;
  }
}

type Store = {
  entries: Entry[];
  loaded: boolean;
  /** True when stored data could not be read; writes are blocked so nothing gets overwritten. */
  loadFailed: boolean;
  add: (e: Omit<Entry, 'id' | 'createdAt'>) => Promise<Entry>;
  remove: (id: string) => Promise<void>;
  get: (id: string) => Entry | undefined;
};

const Ctx = createContext<Store | null>(null);

/** Best-effort removal of a native recording file that no entry uses any more. */
export function deleteAudioFile(uri?: string) {
  if (!uri || Platform.OS === 'web' || !uri.startsWith('file://')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Leaving an orphaned file behind is harmless.
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  // Source of truth for writes, kept in refs so back-to-back calls never use a stale list.
  const current = useRef<Entry[]>([]);
  const status = useRef<'loading' | 'ready' | 'failed'>('loading');
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const apply = useCallback((list: Entry[]) => {
    current.current = list;
    setEntries(list);
  }, []);

  useEffect(() => {
    (async () => {
      let raw: string | null;
      try {
        raw = await AsyncStorage.getItem(KEY);
      } catch {
        // Storage unreadable: block writes so we never overwrite data we couldn't see.
        status.current = 'failed';
        setLoadFailed(true);
        return;
      }
      if (raw === null) {
        apply(SEED);
        status.current = 'ready';
        AsyncStorage.setItem(KEY, JSON.stringify(SEED)).catch(() => {});
        return;
      }
      const parsed = parseStored<Entry>(raw);
      if (parsed.ok) {
        apply(parsed.entries);
        status.current = 'ready';
        return;
      }
      // Corrupt data: back it up under its own key before anything can overwrite it.
      try {
        await AsyncStorage.setItem(backupKey(KEY, Date.now()), raw);
        status.current = 'ready';
      } catch {
        status.current = 'failed';
        setLoadFailed(true);
      }
    })().finally(() => setLoaded(true));
  }, [apply]);

  // Web: another open tab changed the entries, so pick up its version.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || e.newValue === null) return;
      const parsed = parseStored<Entry>(e.newValue);
      if (parsed.ok) apply(parsed.entries);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [apply]);

  /** Serialised write: re-read storage, apply the change, save, and only then update the screen. */
  const commit = useCallback(
    (change: (list: Entry[]) => Entry[]) => {
      const run = queue.current.then(async () => {
        if (status.current !== 'ready') {
          throw new StoreError(status.current === 'loading' ? 'not-loaded' : 'load-failed');
        }
        // Start from what is stored now, so a second tab's saves are never overwritten.
        let base = current.current;
        try {
          const latest = await AsyncStorage.getItem(KEY);
          if (latest !== null) {
            const parsed = parseStored<Entry>(latest);
            if (parsed.ok) base = parsed.entries;
            else await AsyncStorage.setItem(backupKey(KEY, Date.now()), latest);
          }
        } catch {
          // Could not re-read; fall back to the in-memory list we loaded.
        }
        const next = change(base);
        try {
          await AsyncStorage.setItem(KEY, JSON.stringify(next));
        } catch (e) {
          throw new StoreError(isQuotaError(e) ? 'quota' : 'write-failed', e);
        }
        apply(next);
      });
      queue.current = run.catch(() => {});
      return run;
    },
    [apply],
  );

  const add = useCallback<Store['add']>(
    async (e) => {
      const entry: Entry = {
        ...e,
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
      };
      await commit((list) => [entry, ...list]);
      return entry;
    },
    [commit],
  );

  const remove = useCallback(
    async (id: string) => {
      let removed: Entry | undefined;
      await commit((list) => {
        removed = list.find((x) => x.id === id);
        return list.filter((x) => x.id !== id);
      });
      deleteAudioFile(removed?.audioUri);
    },
    [commit],
  );

  const get = useCallback((id: string) => entries.find((e) => e.id === id), [entries]);

  const value = useMemo(
    () => ({ entries, loaded, loadFailed, add, remove, get }),
    [entries, loaded, loadFailed, add, remove, get],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

export const LOAD_FAILED_MESSAGE =
  'जतन केलेल्या नोंदी वाचता आल्या नाहीत. त्या सुरक्षित राहाव्यात म्हणून नवीन नोंद सध्या थांबवली आहे. अ‍ॅप बंद करून पुन्हा उघडा.';

/** Marathi message for a failed save. */
export function saveErrorMessage(e: unknown) {
  if (e instanceof StoreError) {
    if (e.reason === 'quota')
      return 'फोन/ब्राउझरमधील जागा भरली आहे. आवाजाशिवाय ही नोंद जतन करून पहा. जुन्या नोंदी हटवण्याआधी "माहिती" मधून निर्यात करून ठेवा.';
    if (e.reason === 'not-loaded') return 'नोंदी अजून लोड होत आहेत. थोड्या वेळाने पुन्हा प्रयत्न करा.';
    if (e.reason === 'load-failed') return LOAD_FAILED_MESSAGE;
  }
  return 'नोंद जतन करता आली नाही. पुन्हा प्रयत्न करा.';
}
