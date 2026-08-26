export type Priority = 'low' | 'medium' | 'high';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  description?: string;
  day: number;
  month: number;
  year: number;
  completed: boolean;
  priority: Priority;
  category: string;
  goalId?: string;
  recurrence?: Recurrence;
  recurrenceGroup?: string;
  duration?: number; // minutes
  completedAt?: string | null;
  userId: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  targetDate?: string;
  color: string;
  icon?: string;
  completed: boolean;
  userId: string;
  createdAt: string;
  updatedAt?: string;
}

export type TaskInput = Omit<Task, 'id' | 'userId' | 'createdAt'>;
export type GoalInput = Omit<Goal, 'id' | 'userId' | 'createdAt'>;

export type ViewKey = 'dashboard' | 'day' | 'calendar' | 'tasks' | 'goals' | 'ai' | 'settings';

export interface UserInfo {
  uid: string;
  name: string | null;
  email: string | null;
  photoURL: string | null;
}

export type StoreMode = 'local' | 'firebase';

export interface DataSnapshot {
  tasks: Task[];
  goals: Goal[];
}

export interface StoreApi {
  mode: StoreMode;
  user: UserInfo | null;
  getSnapshot(): DataSnapshot;
  subscribe(cb: () => void): () => void;
  addTask(input: TaskInput): Promise<void>;
  updateTask(id: string, patch: Partial<Task>): Promise<void>;
  deleteTask(id: string): Promise<void>;
  toggleTask(task: Task, completed: boolean): Promise<void>;
  addGoal(input: GoalInput): Promise<void>;
  updateGoal(id: string, patch: Partial<Goal>): Promise<void>;
  deleteGoal(id: string): Promise<void>;
}
