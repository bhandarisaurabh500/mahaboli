import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { EntryType } from './data';
import { SEED } from './seed';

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
const BACKUP_KEY = 'mahaboli.entries.corrupt-backup';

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

function isEntry(v: unknown): v is Entry {
  if (!v || typeof v !== 'object') return false;
  const e = v as Record<string, unknown>;
  return typeof e.id === 'string' && typeof e.text === 'string' && typeof e.dialect === 'string';
}

function isQuotaError(e: unknown) {
  const name = (e as { name?: string })?.name ?? '';
  const msg = String((e as { message?: string })?.message ?? e);
  return name === 'QuotaExceededError' || /quota|exceeded|full/i.test(msg);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  // The source of truth for writes. Kept in a ref so back-to-back add/remove calls
  // never work from a stale copy of the list.
  const current = useRef<Entry[]>([]);
  const writable = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    (async () => {
      let raw: string | null;
      try {
        raw = await AsyncStorage.getItem(KEY);
      } catch {
        // Storage unreadable: keep writes blocked so we don't overwrite data we couldn't see.
        setLoadFailed(true);
        return;
      }
      if (raw === null) {
        current.current = SEED;
        writable.current = true;
        setEntries(SEED);
        AsyncStorage.setItem(KEY, JSON.stringify(SEED)).catch(() => {});
        return;
      }
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error('not an array');
        const valid = parsed.filter(isEntry);
        current.current = valid;
        writable.current = true;
        setEntries(valid);
      } catch {
        // Corrupt data: back it up before anything can overwrite it, then start fresh.
        try {
          await AsyncStorage.setItem(BACKUP_KEY, raw);
          current.current = [];
          writable.current = true;
        } catch {
          setLoadFailed(true);
        }
      }
    })().finally(() => setLoaded(true));
  }, []);

  /** Serialised write: storage first, UI second, so the screen never shows unsaved data. */
  const commit = useCallback((change: (list: Entry[]) => Entry[]) => {
    const run = queue.current.then(async () => {
      if (!writable.current) throw new StoreError(loaded ? 'load-failed' : 'not-loaded');
      const next = change(current.current);
      try {
        await AsyncStorage.setItem(KEY, JSON.stringify(next));
      } catch (e) {
        throw new StoreError(isQuotaError(e) ? 'quota' : 'write-failed', e);
      }
      current.current = next;
      setEntries(next);
    });
    queue.current = run.catch(() => {});
    return run;
  }, [loaded]);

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

  const remove = useCallback((id: string) => commit((list) => list.filter((x) => x.id !== id)), [commit]);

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

/** Marathi message for a failed save. */
export function saveErrorMessage(e: unknown) {
  if (e instanceof StoreError) {
    if (e.reason === 'quota')
      return 'फोन/ब्राउझरमधील जागा भरली आहे. आवाजाशिवाय नोंद करून पहा, किंवा "माहिती" मधून नोंदी निर्यात करून जुन्या हटवा.';
    if (e.reason === 'not-loaded') return 'नोंदी अजून लोड होत आहेत. थोड्या वेळाने पुन्हा प्रयत्न करा.';
    if (e.reason === 'load-failed')
      return 'जतन केलेल्या नोंदी वाचता आल्या नाहीत, म्हणून त्या सुरक्षित ठेवण्यासाठी नवीन नोंद थांबवली आहे. अ‍ॅप पुन्हा उघडून पहा.';
  }
  return 'नोंद जतन करता आली नाही. पुन्हा प्रयत्न करा.';
}
