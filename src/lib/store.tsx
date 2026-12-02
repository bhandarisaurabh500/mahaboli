import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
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

type Store = {
  entries: Entry[];
  loaded: boolean;
  add: (e: Omit<Entry, 'id' | 'createdAt'>) => Promise<Entry>;
  remove: (id: string) => Promise<void>;
  get: (id: string) => Entry | undefined;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setEntries(JSON.parse(raw));
        else {
          setEntries(SEED);
          AsyncStorage.setItem(KEY, JSON.stringify(SEED)).catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const persist = useCallback(async (next: Entry[]) => {
    setEntries(next);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  }, []);

  const add = useCallback<Store['add']>(
    async (e) => {
      const entry: Entry = {
        ...e,
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
      };
      await persist([entry, ...entries]);
      return entry;
    },
    [entries, persist],
  );

  const remove = useCallback(
    async (id: string) => {
      await persist(entries.filter((e) => e.id !== id));
    },
    [entries, persist],
  );

  const get = useCallback((id: string) => entries.find((e) => e.id === id), [entries]);

  const value = useMemo(() => ({ entries, loaded, add, remove, get }), [entries, loaded, add, remove, get]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
