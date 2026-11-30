import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../firebaseConfig';
import { CLIP_BY_ID, CONCEPT_CLIPS, LEARNING_QUESTIONS, LEARNING_SKILLS, placementQuestionIds, QUESTION_BY_ID } from './catalog';
import { answerPlacement, answerPlanQuestion, buildDailyPlan, finishPlanClip, initialLearningState, learningStorageKey, learningSummary, localDay, parseLearningState, planProgress, recordAnswer, savePlanClipPosition, startPlacement } from './engine';
import type { LearningState } from './types';

type Snapshot = { data: LearningState; loading: boolean; error: 'load' | 'save' | null };
type Store = {
  key: string; snapshot: Snapshot; listeners: Set<() => void>;
  loading: Promise<void> | null; queue: Promise<unknown>;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => Snapshot;
};
const stores = new Map<string, Store>();
const SERVER_SNAPSHOT: Snapshot = { data: initialLearningState(), loading: true, error: null };
function storeFor(uid: string | null): Store {
  const key = learningStorageKey(uid);
  const existing = stores.get(key);
  if (existing) return existing;
  const listeners = new Set<() => void>();
  const store: Store = {
    key, snapshot: { data: initialLearningState(), loading: true, error: null }, listeners,
    loading: null, queue: Promise.resolve(),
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
      const data = parseLearningState(await AsyncStorage.getItem(store.key));
      publish(store, { data, loading: false, error: null });
    } catch {
      // Preserve unreadable data; never silently overwrite it with empty progress.
      publish(store, { ...store.snapshot, loading: false, error: 'load' });
    }
  })();
  return store.loading;
}
function update(store: Store, operation: (state: LearningState) => LearningState): Promise<boolean> {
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
function subscribeOwner(listener: () => void) {
  return onAuthStateChanged(auth, () => listener());
}
function ownerSnapshot(): string | null { return auth.currentUser?.uid ?? null; }
function useToday() {
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    const refresh = () => setToday(localDay(new Date()));
    const interval = setInterval(refresh, 60000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { clearInterval(interval); listener.remove(); };
  }, []);
  return today;
}

/** Local, per-account learning evidence. No entitlements or AI replies are faked. */
export function useLearning() {
  const uid = useSyncExternalStore(subscribeOwner, ownerSnapshot, () => null);
  const store = useMemo(() => storeFor(uid), [uid]);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => SERVER_SNAPSHOT);
  const today = useToday();
  const { data: state } = snapshot;
  useEffect(() => { void load(store); }, [store]);
  useEffect(() => {
    if (snapshot.loading || snapshot.error || !state.placement?.completedAt || state.plans[today]) return;
    void update(store, current => {
      if (current.plans[today]) return current;
      const plan = buildDailyPlan(current, LEARNING_QUESTIONS, LEARNING_SKILLS, CONCEPT_CLIPS, today);
      return plan ? { ...current, plans: { ...current.plans, [today]: plan } } : current;
    });
  }, [snapshot.loading, snapshot.error, state.placement?.completedAt, state.plans, store, today]);
  const plan = state.plans[today] ?? null;
  const summary = useMemo(() => learningSummary(state, LEARNING_SKILLS, today), [state, today]);
  return {
    state, today, plan, summary, loading: snapshot.loading, error: snapshot.error,
    clip: plan ? CLIP_BY_ID.get(plan.clipId) ?? null : null,
    progress: plan ? planProgress(state, plan) : null,
    beginPlacement: () => update(store, current => startPlacement(current, placementQuestionIds(), new Date())),
    answerPlacement: (questionId: string, selected: number) => update(store, current => {
      const question = QUESTION_BY_ID.get(questionId);
      if (!question) throw new Error('Question unavailable');
      return answerPlacement(current, question, selected, LEARNING_SKILLS, new Date());
    }),
    markClipWatched: (clipId: string, day = today) => update(store, current => finishPlanClip(current, clipId, day)),
    saveClipPosition: (clipId: string, position: number, day = today) => update(store, current => {
      const clip = CLIP_BY_ID.get(clipId);
      return clip ? savePlanClipPosition(current, clip, day, position) : current;
    }),
    answerDaily: (kind: 'practice' | 'review', questionId: string, selected: number, day = today) => update(store, current => {
      const question = QUESTION_BY_ID.get(questionId);
      if (!question) throw new Error('Question unavailable');
      return answerPlanQuestion(current, question, kind, selected, day, new Date());
    }),
    recordPractice: (questionId: string, selected: number, eventId: string, helped = false) => update(store, current => {
      const question = QUESTION_BY_ID.get(questionId);
      if (!question) throw new Error('Question unavailable');
      return recordAnswer(current, question, { id: eventId, selected, kind: 'practice', helped, now: new Date() });
    }),
    retryAnswer: (questionId: string, selected: number, eventId: string, day = today) => update(store, current => {
      const question = QUESTION_BY_ID.get(questionId);
      if (!question) throw new Error('Question unavailable');
      return recordAnswer(current, question, { id: eventId, selected, kind: 'retry', helped: true, planDay: day, now: new Date() });
    }),
    retryLoad: () => {
      if (store.snapshot.loading) return;
      publish(store, { ...store.snapshot, loading: true });
      store.loading = null;
      void load(store);
    },
  };
}

export async function clearCurrentLearningProgress() {
  const store = storeFor(ownerSnapshot());
  return update(store, () => initialLearningState());
}
