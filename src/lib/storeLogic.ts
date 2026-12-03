// Pure helpers for the entry store. No React Native imports, so they can be unit-tested with `node --test`.

export type StoredEntry = { id: string; text: string; dialect: string; [k: string]: unknown };

export function isEntry(v: unknown): v is StoredEntry {
  if (!v || typeof v !== 'object') return false;
  const e = v as Record<string, unknown>;
  return typeof e.id === 'string' && typeof e.text === 'string' && typeof e.dialect === 'string';
}

/** Parse what is in storage. `ok: false` means the data is corrupt and must be backed up, not overwritten. */
export function parseStored<T extends StoredEntry>(raw: string): { ok: true; entries: T[] } | { ok: false } {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { ok: false };
    return { ok: true, entries: parsed.filter(isEntry) as T[] };
  } catch {
    return { ok: false };
  }
}

export function isQuotaError(e: unknown): boolean {
  const name = (e as { name?: string } | null)?.name ?? '';
  const code = (e as { code?: number } | null)?.code;
  const msg = String((e as { message?: string } | null)?.message ?? e);
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || /quota/i.test(msg);
}

/** Each corrupt-data backup gets its own key so a later corruption never overwrites an earlier backup. */
export function backupKey(base: string, now: number): string {
  return `${base}.corrupt-backup.${now}`;
}
