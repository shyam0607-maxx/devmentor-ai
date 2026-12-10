'use client';

/* Finished full-stack modules, kept in this browser for each account (the server has nowhere to store them). */
import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

function storageKey() {
  try {
    const user = JSON.parse(localStorage.getItem('user') ?? '{}');
    return `fsDone:${user.id ?? user.email ?? 'guest'}`;
  } catch {
    return 'fsDone:guest';
  }
}
const read = () => localStorage.getItem(storageKey()) ?? '';

export function completeModule(key: string) {
  const done = new Set(read().split(',').filter(Boolean));
  done.add(key);
  localStorage.setItem(storageKey(), [...done].join(','));
  listeners.forEach((fn) => fn());
}

/* Keys look like `${techId}-${moduleId}`. */
export function useCompletedModules(): Set<string> {
  const raw = useSyncExternalStore(subscribe, read, () => '');
  return new Set(raw.split(',').filter(Boolean));
}
