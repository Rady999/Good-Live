import type { Goal, GoalInput, StoreApi, StoreMode, Task, TaskInput, UserInfo } from './types';
import { localAdapter } from './localStore';
import {
  deleteGoalWithTasks,
  firebaseAdapter,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeGoals,
  subscribeTasks,
} from './firebaseStore';
import { expandRecurringTask, validateTaskInput } from './taskUtils';
import { uid } from './constants';

const CACHE_TASKS = 'nazzim.cache.tasks.v1';
const CACHE_GOALS = 'nazzim.cache.goals.v1';
const MODE_KEY = 'nazzim.mode.v1';

/** Storage that never throws (sandboxed iframes can block localStorage). */
function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

interface State {
  mode: StoreMode;
  user: UserInfo | null;
  tasks: Task[];
  goals: Goal[];
  ready: boolean;
  saving: boolean;
  error: string | null;
  authBusy: boolean;
  offline: boolean;
}

const listeners = new Set<() => void>();

const state: State = {
  mode: (storageGet(MODE_KEY) as StoreMode) || 'local',
  user: null,
  tasks: [],
  goals: [],
  ready: false,
  saving: false,
  error: null,
  authBusy: false,
  offline: false,
};

function emit(): void {
  listeners.forEach((cb) => cb());
}

function cacheTasks(): void {
  try {
    storageSet(CACHE_TASKS, JSON.stringify(state.tasks.slice(0, 2000)));
  } catch {
    /* ignore quota */
  }
}
function cacheGoals(): void {
  try {
    storageSet(CACHE_GOALS, JSON.stringify(state.goals.slice(0, 2000)));
  } catch {
    /* ignore quota */
  }
}

function setError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('[store]', err);
  state.error = msg;
  emit();
}

let unsubTasks: (() => void) | null = null;
let unsubGoals: (() => void) | null = null;

async function refreshRemote(): Promise<void> {
  if (!state.user) return;
  const [tasks, goals] = await Promise.all([
    firebaseAdapter.loadTasks(),
    firebaseAdapter.loadGoals(),
  ]);
  state.tasks = tasks;
  state.goals = goals;
  cacheTasks();
  cacheGoals();
  emit();
}

async function attachFirebaseListeners(): Promise<void> {
  if (!state.user) return;
  unsubTasks?.();
  unsubGoals?.();
  unsubTasks = subscribeTasks(
    state.user.uid,
    (tasks) => {
      state.tasks = tasks;
      cacheTasks();
      emit();
    },
    (e) => {
      state.offline = true;
      console.warn('tasks listener', e);
    },
  );
  unsubGoals = subscribeGoals(
    state.user.uid,
    (goals) => {
      state.goals = goals;
      cacheGoals();
      emit();
    },
    (e) => {
      state.offline = true;
      console.warn('goals listener', e);
    },
  );
}

function detachListeners(): void {
  unsubTasks?.();
  unsubGoals?.();
  unsubTasks = null;
  unsubGoals = null;
}

export interface FullStore extends StoreApi {
  readonly mode: StoreMode;
  readonly user: UserInfo | null;
  readonly ready: boolean;
  readonly saving: boolean;
  readonly error: string | null;
  readonly offline: boolean;
  init(): Promise<void>;
  login(): Promise<void>;
  logout(): Promise<void>;
}

export const store = {
  get mode(): StoreMode {
    return state.mode;
  },
  get user(): UserInfo | null {
    return state.user;
  },
  get ready(): boolean {
    return state.ready;
  },
  get saving(): boolean {
    return state.saving;
  },
  get error(): string | null {
    return state.error;
  },
  get offline(): boolean {
    return state.offline;
  },

  getSnapshot(): { tasks: Task[]; goals: Goal[] } {
    return { tasks: state.tasks, goals: state.goals };
  },

  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },

  async init(): Promise<void> {
    // Local-first: load cache immediately
    try {
      state.tasks = JSON.parse(storageGet(CACHE_TASKS) || '[]');
      state.goals = JSON.parse(storageGet(CACHE_GOALS) || '[]');
    } catch {
      state.tasks = [];
      state.goals = [];
    }

    // Detect existing Firebase session
    subscribeAuth(async (user) => {
      state.user = user;
      state.authBusy = false;
      if (user) {
        state.mode = 'firebase';
        storageSet(MODE_KEY, 'firebase');
        try {
          await refreshRemote();
          await attachFirebaseListeners();
        } catch (e) {
          setError(e);
        }
      } else if (state.mode === 'firebase') {
        state.mode = 'local';
        storageSet(MODE_KEY, 'local');
        detachListeners();
      }
      state.ready = true;
      emit();
    });
  },

  async login(): Promise<void> {
    state.authBusy = true;
    emit();
    try {
      const user = await signInWithGoogle();
      state.user = user;
      state.mode = 'firebase';
      storageSet(MODE_KEY, 'firebase');
      await refreshRemote();
      await attachFirebaseListeners();
      state.authBusy = false;
      state.ready = true;
      emit();
    } catch (e) {
      state.authBusy = false;
      setError(e);
      throw e;
    }
  },

  async logout(): Promise<void> {
    try {
      await signOutUser();
    } catch (e) {
      setError(e);
    }
    detachListeners();
    state.user = null;
    state.mode = 'local';
    storageSet(MODE_KEY, 'local');
    state.ready = true;
    emit();
  },

  async addTask(input: TaskInput): Promise<void> {
    const err = validateTaskInput(input);
    if (err) throw new Error(err);
    const now = new Date().toISOString();
    const userId = state.user?.uid ?? 'local';
    const base: Task = {
      ...input,
      id: uid(),
      userId,
      createdAt: now,
    };
    // Materialize recurring occurrences for both modes (ids are stable per group)
    const occurrences = expandRecurringTask(input, { id: base.id, createdAt: now, userId }).slice(0, 120);

    // Optimistic update
    const existingIds = new Set(state.tasks.map((t) => t.id));
    const fresh = occurrences.filter((o) => !existingIds.has(o.id));
    state.tasks = [...fresh, ...state.tasks];
    state.saving = true;
    emit();

    try {
      if (state.mode === 'firebase') {
        await firebaseAdapter.saveTask(base);
      } else {
        for (const occ of occurrences) await localAdapter.saveTask(occ);
      }
    } catch (e) {
      // Rollback optimistic insert
      const ids = new Set(fresh.map((t) => t.id));
      state.tasks = state.tasks.filter((t) => !ids.has(t.id));
      setError(e);
      throw e;
    } finally {
      state.saving = false;
      cacheTasks();
      emit();
    }
  },

  async updateTask(id: string, patch: Partial<Task>): Promise<void> {
    const prev = state.tasks.find((t) => t.id === id);
    state.tasks = state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
    cacheTasks();
    emit();
    try {
      if (state.mode === 'firebase') await firebaseAdapter.updateTask(id, patch);
      else await localAdapter.updateTask(id, patch);
    } catch (e) {
      if (prev) state.tasks = state.tasks.map((t) => (t.id === id ? prev : t));
      setError(e);
      throw e;
    } finally {
      emit();
    }
  },

  async deleteTask(id: string): Promise<void> {
    const prev = state.tasks;
    state.tasks = state.tasks.filter((t) => t.id !== id);
    cacheTasks();
    emit();
    try {
      if (state.mode === 'firebase') await firebaseAdapter.deleteTask(id);
      else await localAdapter.deleteTask(id);
    } catch (e) {
      state.tasks = prev;
      setError(e);
      throw e;
    } finally {
      emit();
    }
  },

  async toggleTask(task: Task, completed: boolean): Promise<void> {
    await store.updateTask(task.id, {
      completed,
      completedAt: completed ? new Date().toISOString() : null,
    });
  },

  async addGoal(input: GoalInput): Promise<void> {
    const now = new Date().toISOString();
    const goal: Goal = {
      ...input,
      id: uid(),
      userId: state.user?.uid ?? 'local',
      createdAt: now,
    };
    state.goals = [goal, ...state.goals];
    cacheGoals();
    emit();
    try {
      if (state.mode === 'firebase') await firebaseAdapter.saveGoal(goal);
      else await localAdapter.saveGoal(goal);
    } catch (e) {
      state.goals = state.goals.filter((g) => g.id !== goal.id);
      setError(e);
      throw e;
    } finally {
      emit();
    }
  },

  async updateGoal(id: string, patch: Partial<Goal>): Promise<void> {
    const prev = state.goals.find((g) => g.id === id);
    state.goals = state.goals.map((g) => (g.id === id ? { ...g, ...patch } : g));
    cacheGoals();
    emit();
    try {
      if (state.mode === 'firebase') await firebaseAdapter.updateGoal(id, patch);
      else await localAdapter.updateGoal(id, patch);
    } catch (e) {
      if (prev) state.goals = state.goals.map((g) => (g.id === id ? prev : g));
      setError(e);
      throw e;
    } finally {
      emit();
    }
  },

  async deleteGoal(id: string): Promise<void> {
    const prev = state.goals;
    state.goals = state.goals.filter((g) => g.id !== id);
    cacheGoals();
    emit();
    try {
      if (state.mode === 'firebase') {
        const taskIds = state.tasks.filter((t) => t.goalId === id).map((t) => t.id);
        await deleteGoalWithTasks(id, taskIds);
        state.tasks = state.tasks.map((t) => (t.goalId === id ? { ...t, goalId: undefined } : t));
      } else {
        await localAdapter.deleteGoal(id);
        state.tasks = state.tasks.map((t) => (t.goalId === id ? { ...t, goalId: undefined } : t));
      }
    } catch (e) {
      state.goals = prev;
      setError(e);
      throw e;
    } finally {
      cacheTasks();
      emit();
    }
  },
} as FullStore;

export type Store = typeof store;
export { state };
