import { useSyncExternalStore } from 'react';
import { useEngine, type LogEntry } from 'zmusic-engine';

let seenId = -1;
const listeners = new Set<() => void>();

export const isSerious = (entry: LogEntry) => entry.level === 'Error' || entry.level === 'Fatal';

/** True while the bug log holds an error the user hasn't opened the log to see. */
export function useSeriousErrors(): boolean {
  const entries = useEngine('bugLog');
  const seen = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => seenId,
  );
  return entries?.some((entry) => isSerious(entry) && entry.id > seen) ?? false;
}

export function markErrorsSeen(entries: LogEntry[]) {
  seenId = entries.reduce((max, entry) => Math.max(max, entry.id), seenId);
  listeners.forEach((listener) => listener());
}
