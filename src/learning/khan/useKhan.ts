import { useEffect, useMemo, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../../firebaseConfig';
import { localDay } from '../engine';
import { COURSE_SKILL_IDS, ITEM_BY_ID, UNITS } from './course';
import {
  BADGES, badgeFacts, finishSession, initialKhanState, learnerLevel, parseKhanState, recordArticle, recordVideo,
  totalEnergy, weeklyStreak, type AnswerResult, type DownloadSettings, type KhanState, type SessionKind, type SessionRecord,
} from './mastery';

type Snapshot = { data: KhanState; loading: boolean; error: 'load' | 'save' | null };
type Store = {
  key: string; snapshot: Snapshot; listeners: Set<() => void>; loading: Promise<void> | null; queue: Promise<unknown>;
  subscribe: (listener: () => void) => () => void; getSnapshot: () => Snapshot;
};
const stores = new Map<string, Store>();
const SERVER: Snapshot = { data: initialKhanState(), loading: true, error: null };

export const khanStorageKey = (uid: string | null) => `@snapmath_khan_v1:${uid ? `user:${encodeURIComponent(uid)}` : 'guest'}`;

function storeFor(uid: string | null): Store {
  const key = khanStorageKey(uid);
  const existing = stores.get(key);
  if (existing) return existing;
  const listeners = new Set<() => void>();
  const store: Store = {
    key, snapshot: { data: initialKhanState(), loading: true, error: null }, listeners, loading: null, queue: Promise.resolve(),
    subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getSnapshot: () => store.snapshot,
  };
  stores.set(key, store);
  return store;
}
function publish(store: Store, snapshot: Snapshot) {
  store.snapshot = snapshot;
  for (const listener of store.listeners) listener();
}
function load(store: Store) {
  if (store.loading) return store.loading;
  store.loading = (async () => {
    try {
      publish(store, { data: parseKhanState(await AsyncStorage.getItem(store.key)), loading: false, error: null });
    } catch {
      // Keep unreadable progress on disk instead of overwriting it with an empty record.
      publish(store, { ...store.snapshot, loading: false, error: 'load' });
    }
  })();
  return store.loading;
}
function update(store: Store, operation: (state: KhanState) => KhanState): Promise<boolean> {
  const write = store.queue.catch(() => {}).then(async () => {
    await load(store);
    if (store.snapshot.error === 'load') return false;
    try {
      const data = operation(store.snapshot.data);
      if (data === store.snapshot.data) return true;
      await AsyncStorage.setItem(store.key, JSON.stringify(data));
      publish(store, { data, loading: false, error: null });
      return true;
    } catch {
      publish(store, { ...store.snapshot, error: 'save' });
      return false;
    }
  });
  store.queue = write;
  return write;
}
const subscribeOwner = (listener: () => void) => onAuthStateChanged(auth, () => listener());
const ownerSnapshot = () => auth.currentUser?.uid ?? null;

export function useKhan() {
  const uid = useSyncExternalStore(subscribeOwner, ownerSnapshot, () => null);
  const store = useMemo(() => storeFor(uid), [uid]);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => SERVER);
  useEffect(() => { void load(store); }, [store]);
  const state = snapshot.data;
  const today = localDay(new Date());
  const derived = useMemo(() => {
    const energy = totalEnergy(state);
    const facts = badgeFacts(state, UNITS.map(unit => unit.skillIds), COURSE_SKILL_IDS, today);
    return {
      energy,
      level: learnerLevel(energy),
      weekStreak: weeklyStreak(state, today),
      earnedBadges: BADGES.filter(badge => badge.earned(facts)).map(badge => badge.id),
    };
  }, [state, today]);
  return {
    state, loading: snapshot.loading, error: snapshot.error, today, ...derived,
    finishSession: async (input: { id: string; kind: SessionKind; refId: string; unitId: string; results: AnswerResult[]; seconds: number }) => {
      let session: SessionRecord | null = null;
      const ok = await update(store, current => {
        const result = finishSession(current, { ...input, now: new Date() });
        session = result.session;
        return result.state;
      });
      return ok ? session as SessionRecord | null : null;
    },
    recordVideo: (itemId: string, positionSec: number, watchedDeltaSec: number, durationSec: number) =>
      update(store, current => recordVideo(current, itemId, { positionSec, watchedDeltaSec, durationSec, now: new Date() })),
    recordArticle: (itemId: string, seconds: number) => update(store, current => recordArticle(current, itemId, seconds, new Date())),
    toggleBookmark: (itemId: string) => update(store, current => {
      const removing = current.bookmarks.some(bookmark => bookmark.itemId === itemId);
      const item = ITEM_BY_ID.get(itemId);
      const downloads = { ...current.downloads };
      if (!removing && current.settings.autoDownload && item?.video) downloads[itemId] = { at: new Date().toISOString(), bytes: item.video.bytes };
      return {
        ...current,
        downloads,
        bookmarks: removing
          ? current.bookmarks.filter(bookmark => bookmark.itemId !== itemId)
          : [{ itemId, at: new Date().toISOString() }, ...current.bookmarks],
      };
    }),
    removeBookmarks: (ids: string[]) => update(store, current => ({
      ...current,
      bookmarks: current.bookmarks.filter(bookmark => !ids.includes(bookmark.itemId)),
      downloads: Object.fromEntries(Object.entries(current.downloads).filter(([id]) => !ids.includes(id))),
    })),
    setDownloaded: (itemId: string, bytes: number | null, on: boolean) => update(store, current => {
      const downloads = { ...current.downloads };
      if (on) downloads[itemId] = { at: new Date().toISOString(), bytes };
      else delete downloads[itemId];
      return { ...current, downloads };
    }),
    setSettings: (patch: Partial<DownloadSettings>) => update(store, current => ({ ...current, settings: { ...current.settings, ...patch } })),
    setAvatar: (avatarId: string) => update(store, current => ({ ...current, avatarId })),
    retryLoad: () => {
      if (store.snapshot.loading) return;
      publish(store, { ...store.snapshot, loading: true });
      store.loading = null;
      void load(store);
    },
  };
}

/** Resets the signed-in account's course progress (mastery, energy, badges, bookmarks, downloads). */
export async function clearCurrentKhanProgress() {
  return update(storeFor(ownerSnapshot()), () => initialKhanState());
}
