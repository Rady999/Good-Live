import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { initFirebase } from './firebase';
import type { Goal, Task, UserInfo } from './types';
import type { StorageAdapter } from './storage';
import { expandRecurringTask } from './taskUtils';

const { db, auth } = initFirebase();

export const firestoreCollectionTasks = () => collection(db, 'tasks');
export const firestoreCollectionGoals = () => collection(db, 'goals');

export function subscribeAuth(cb: (user: UserInfo | null) => void): () => void {
  return onAuthStateChanged(auth, (u) => {
    if (u) {
      cb({ uid: u.uid, name: u.displayName, email: u.email, photoURL: u.photoURL });
    } else {
      cb(null);
    }
  });
}

export async function signInWithGoogle(): Promise<UserInfo> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  const u = result.user;
  return { uid: u.uid, name: u.displayName, email: u.email, photoURL: u.photoURL };
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function loadTasksRemote(userId: string): Promise<Task[]> {
  const q = query(firestoreCollectionTasks(), where('userId', '==', userId), limit(5000));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Task);
}

export async function loadGoalsRemote(userId: string): Promise<Goal[]> {
  const q = query(firestoreCollectionGoals(), where('userId', '==', userId), limit(5000));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Goal);
}

/** Subscribe to realtime changes for the signed-in user (client-side sorting). */
export function subscribeTasks(
  userId: string,
  onData: (tasks: Task[]) => void,
  onError?: (e: unknown) => void,
): () => void {
  const q = query(firestoreCollectionTasks(), where('userId', '==', userId), limit(5000));
  return onSnapshot(
    q,
    (snap) => {
      const tasks = snap.docs.map((d) => d.data() as Task);
      onData(tasks);
    },
    (err) => onError?.(err),
  );
}

export function subscribeGoals(
  userId: string,
  onData: (goals: Goal[]) => void,
  onError?: (e: unknown) => void,
): () => void {
  const q = query(firestoreCollectionGoals(), where('userId', '==', userId), limit(5000));
  return onSnapshot(
    q,
    (snap) => {
      const goals = snap.docs.map((d) => d.data() as Goal);
      onData(goals);
    },
    (err) => onError?.(err),
  );
}

/** Drop undefined values so updateDoc() never receives unsupported field values. */
function cleanPatch(patch: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export const firebaseAdapter: StorageAdapter = {
  async loadTasks() {
    const u = auth.currentUser;
    if (!u) return [];
    return loadTasksRemote(u.uid);
  },
  async loadGoals() {
    const u = auth.currentUser;
    if (!u) return [];
    return loadGoalsRemote(u.uid);
  },

  /** Saves a task. If the input carries a recurrence, materializes future occurrences. */
  async saveTask(task: Task) {
    const u = auth.currentUser;
    if (!u) throw new Error('لم يتم تسجيل الدخول');
    const occurrences = expandRecurringTask(
      {
        title: task.title,
        description: task.description,
        day: task.day,
        month: task.month,
        year: task.year,
        completed: task.completed,
        priority: task.priority,
        category: task.category,
        goalId: task.goalId,
        recurrence: task.recurrence,
        duration: task.duration,
        completedAt: task.completedAt,
      },
      { id: task.id, createdAt: task.createdAt, userId: task.userId },
    ).slice(0, 120);
    const batch = writeBatch(db);
    for (const occ of occurrences) {
      batch.set(doc(db, 'tasks', occ.id), { ...occ, userId: u.uid });
    }
    await batch.commit();
  },

  async updateTask(id, patch) {
    const u = auth.currentUser;
    if (!u) throw new Error('لم يتم تسجيل الدخول');
    await updateDoc(doc(db, 'tasks', id), {
      ...cleanPatch(patch as Record<string, unknown>),
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteTask(id) {
    const u = auth.currentUser;
    if (!u) throw new Error('لم يتم تسجيل الدخول');
    await deleteDoc(doc(db, 'tasks', id));
  },

  async saveGoal(goal: Goal) {
    const u = auth.currentUser;
    if (!u) throw new Error('لم يتم تسجيل الدخول');
    await setDoc(doc(db, 'goals', goal.id), { ...goal, userId: u.uid });
  },

  async updateGoal(id, patch) {
    const u = auth.currentUser;
    if (!u) throw new Error('لم يتم تسجيل الدخول');
    await updateDoc(doc(db, 'goals', id), {
      ...cleanPatch(patch as Record<string, unknown>),
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteGoal(id) {
    const u = auth.currentUser;
    if (!u) throw new Error('لم يتم تسجيل الدخول');
    await deleteDoc(doc(db, 'goals', id));
  },
};

/** Transactionally delete a goal and unlink its tasks. */
export async function deleteGoalWithTasks(goalId: string, taskIds: string[]): Promise<void> {
  const u = auth.currentUser;
  if (!u) throw new Error('لم يتم تسجيل الدخول');
  await runTransaction(db, async (tx) => {
    tx.delete(doc(db, 'goals', goalId));
    for (const id of taskIds) {
      tx.update(doc(db, 'tasks', id), { goalId: deleteField() });
    }
  });
}

export { onAuthStateChanged };
