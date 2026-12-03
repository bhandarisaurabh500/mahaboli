import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { EntryType } from './data';
import { firebaseEnabled } from './firebaseConfig';
import { deleteRemoteEntry, fetchCommunity, isPermanentError, uploadEntry } from './remote';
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
  /** Upload state of this device's own entries: waiting, sent for review, or rejected by the server. */
  sync?: 'pending' | 'sent' | 'failed';
  /** Approved entry from another contributor, downloaded from the shared dictionary (read-only). */
  community?: boolean;
};

const KEY = 'mahaboli.entries.v1';
const COMMUNITY_KEY = 'mahaboli.community.v1';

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
  /** Everything to show: this device's entries plus approved community entries. */
  entries: Entry[];
  /** Only this device's own entries (what export and delete act on). */
  mine: Entry[];
  /** True when the shared online dictionary is switched on. */
  online: boolean;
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
  const [community, setCommunity] = useState<Entry[]>([]);
  const syncing = useRef(false);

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

  /** Upload this device's entries that haven't reached the shared dictionary yet. Safe to call any time. */
  const syncPending = useCallback(async () => {
    if (!firebaseEnabled || syncing.current || status.current !== 'ready') return;
    syncing.current = true;
    try {
      for (const e of current.current.filter((x) => x.sync === 'pending')) {
        let result: 'sent' | 'failed';
        try {
          await uploadEntry(e);
          result = 'sent';
        } catch (err) {
          if (!isPermanentError(err)) break; // offline or server busy: try again later
          result = 'failed';
        }
        await commit((list) => list.map((x) => (x.id === e.id ? { ...x, sync: result } : x))).catch(() => {});
      }
    } finally {
      syncing.current = false;
    }
  }, [commit]);

  const refreshCommunity = useCallback(async () => {
    if (!firebaseEnabled) return;
    try {
      const list = await fetchCommunity();
      setCommunity(list);
      AsyncStorage.setItem(COMMUNITY_KEY, JSON.stringify(list)).catch(() => {});
    } catch {
      // Offline: keep showing the cached copy.
    }
  }, []);

  // Once local data is ready: show the cached shared dictionary, refresh it, and upload anything pending.
  useEffect(() => {
    if (!loaded || !firebaseEnabled) return;
    AsyncStorage.getItem(COMMUNITY_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = parseStored<Entry>(raw);
        if (parsed.ok) setCommunity((c) => (c.length ? c : parsed.entries));
      })
      .catch(() => {});
    void refreshCommunity();
    void syncPending();
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onOnline = () => {
      void syncPending();
      void refreshCommunity();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [loaded, refreshCommunity, syncPending]);

  const add = useCallback<Store['add']>(
    async (e) => {
      const entry: Entry = {
        ...e,
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        ...(firebaseEnabled ? { sync: 'pending' as const } : {}),
      };
      await commit((list) => [entry, ...list]);
      void syncPending();
      return entry;
    },
    [commit, syncPending],
  );

  const remove = useCallback(
    async (id: string) => {
      const target = current.current.find((x) => x.id === id);
      // Take it off the shared dictionary first; if that fails, keep it here so the user can retry.
      if (firebaseEnabled && target?.sync === 'sent') await deleteRemoteEntry(target);
      let removed: Entry | undefined;
      await commit((list) => {
        removed = list.find((x) => x.id === id);
        return list.filter((x) => x.id !== id);
      });
      deleteAudioFile(removed?.audioUri);
    },
    [commit],
  );

  const all = useMemo(() => {
    if (community.length === 0) return entries;
    const own = new Set(entries.map((e) => e.id));
    return [...entries, ...community.filter((c) => !own.has(c.id))].sort((a, b) => b.createdAt - a.createdAt);
  }, [entries, community]);

  const get = useCallback((id: string) => all.find((e) => e.id === id), [all]);

  const value = useMemo(
    () => ({ entries: all, mine: entries, online: firebaseEnabled, loaded, loadFailed, add, remove, get }),
    [all, entries, loaded, loadFailed, add, remove, get],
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
