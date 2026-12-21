import { dismissKey, type Bar } from "@/lib/cms/bar-view";

export type StorageLike = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

const PREFIX = "pasek:";

export function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readDismissedKeys(storage: StorageLike | null): string[] {
  if (!storage) return [];
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    return keys.sort();
  } catch {
    return [];
  }
}

export function rememberDismissed(storage: StorageLike | null, key: string): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, "1");
    return true;
  } catch {
    return false;
  }
}

export function pruneDismissed(storage: StorageLike | null, bars: Bar[]): void {
  const current = new Map(bars.map((bar) => [bar.id, dismissKey(bar)]));
  for (const key of readDismissedKeys(storage)) {
    const id = key.slice(PREFIX.length, key.indexOf(":", PREFIX.length));
    const keep = current.get(id);
    if (keep === undefined || keep === key) continue;
    try {
      storage?.removeItem(key);
    } catch {
      return;
    }
  }
}
