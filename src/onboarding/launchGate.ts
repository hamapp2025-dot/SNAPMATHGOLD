import { useSyncExternalStore } from 'react';

/**
 * Coordinates the cold-start launch overlay with the first real screen.
 *
 * The overlay keeps animating until (a) the entry route is resolved and (b)
 * every teacher video mounted behind it has its first frame ready, so it hands
 * off straight onto a live screen instead of a still frame. Teacher videos and
 * timed screen copy wait for `launchDone` before they start, so nothing plays
 * unseen behind the overlay.
 */
let routeResolved = false;
let routeResolvedAt = 0;
let holds = 0;
let launchDone = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function markEntryRouteResolved() {
  if (routeResolved) return;
  routeResolved = true;
  routeResolvedAt = Date.now();
  emit();
}

/** Keeps the launch overlay up until the returned release is called (idempotent). */
export function holdLaunch(): () => void {
  if (launchDone) return () => {};
  holds += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds = Math.max(0, holds - 1);
    emit();
  };
}

/** Grace after the route resolves so the destination screen can mount and register its media. */
const MOUNT_GRACE_MS = 250;

export function firstScreenReady(): boolean {
  return routeResolved && holds === 0 && Date.now() - routeResolvedAt >= MOUNT_GRACE_MS;
}

/** Calls `callback` once the first screen is ready (polls so the mount grace is honoured). */
export function whenFirstScreenReady(callback: () => void): () => void {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const check = () => {
    if (cancelled) return;
    if (firstScreenReady()) {
      cancelled = true;
      callback();
      return;
    }
    timer = setTimeout(check, 60);
  };
  check();
  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
}

/** The overlay has started its exit; the first screen is now visible. */
export function markLaunchDone() {
  if (launchDone) return;
  launchDone = true;
  emit();
}

export function isLaunchDone(): boolean {
  return launchDone;
}

export function useLaunchDone(): boolean {
  return useSyncExternalStore(subscribe, isLaunchDone, isLaunchDone);
}
