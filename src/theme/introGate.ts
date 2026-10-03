import { useSyncExternalStore } from 'react';

/**
 * One-way "the launch splash has gone" signal. The splash overlays the app
 * while Home mounts underneath it, so Home's one-shot intro animations
 * (card stagger, ring fills, count-ups) wait for this, or they would finish
 * unseen behind the splash on cold start. Once set it stays set, so any
 * later mount animates straight away.
 */
let introDone = false;
const listeners = new Set<() => void>();

export function markIntroDone() {
  if (introDone) {
    return;
  }
  introDone = true;
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => introDone;

export function useIntroDone(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
