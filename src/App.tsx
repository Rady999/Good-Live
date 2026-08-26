import { lazy, Suspense, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Goal, Task, ViewKey } from './lib/types';
import { todayKey } from './lib/constants';
import { parseDateKey } from './lib/taskUtils';
import { store } from './lib/store';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Dashboard from './components/Dashboard';
import DayView from './components/DayView';
import CalendarView from './components/CalendarView';
import TasksView from './components/TasksView';
import GoalsView from './components/GoalsView';
import SettingsView, { type ThemePref } from './components/SettingsView';
import TaskFormModal from './components/TaskFormModal';
import GoalFormModal from './components/GoalFormModal';
import { Toasts, Spinner } from './components/ui';

// Code-split the AI assistant (pulls in @google/genai)
const AIView = lazy(() => import('./components/AIView'));

const THEME_KEY = 'nazzim.theme.v1';

function readTheme(): ThemePref {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === 'light' || t === 'dark' || t === 'system') return t;
  } catch {
    /* ignore */
  }
  return 'system';
}

export default function App(): React.JSX.Element {
  const snapshot = useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store.getSnapshot(),
    () => store.getSnapshot(),
  );

  const [view, setView] = useState<ViewKey>('dashboard');
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [theme, setTheme] = useState<ThemePref>(readTheme());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [taskForm, setTaskForm] = useState<{ open: boolean; task: Task | null; dateKey?: string }>({ open: false, task: null });
  const [goalForm, setGoalForm] = useState<{ open: boolean; goal: Goal | null }>({ open: false, goal: null });

  // Apply theme
  useEffect(() => {
    const apply = (): void => {
      const dark =
        theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);

  // Init store once
  useEffect(() => {
    store.init().catch(console.error);
  }, []);

  const { tasks, goals } = snapshot;

  const pendingCount = useMemo(() => tasks.filter((t) => !t.completed).length, [tasks]);

  function openTaskForm(task?: Task | null, dateKey?: string): void {
    setTaskForm({ open: true, task: task ?? null, dateKey });
  }

  function openDay(dateKey: string): void {
    setSelectedDate(dateKey);
    setView('day');
  }

  function toggleTheme(): void {
    setTheme((t) => {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (t === 'light') return 'dark';
      if (t === 'dark') return 'light';
      return systemDark ? 'light' : 'dark';
    });
  }

  return (
    <div className="min-h-screen">
      <Sidebar
        view={view}
        onNavigate={setView}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        taskCount={pendingCount}
      />

      <div className="lg:pr-72">
        <TopBar
          onMenu={() => setSidebarOpen(true)}
          onQuickAdd={() => openTaskForm()}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-7">
          {view === 'dashboard' && (
            <Dashboard
              tasks={tasks}
              goals={goals}
              onOpenTaskForm={openTaskForm}
              onOpenGoalForm={() => setGoalForm({ open: true, goal: null })}
              onOpenDay={openDay}
              onOpenAI={() => setView('ai')}
            />
          )}
          {view === 'day' && (
            <DayView
              dateKey={selectedDate}
              tasks={tasks}
              goals={goals}
              onChangeDate={setSelectedDate}
              onOpenTaskForm={(task, dateKey) => openTaskForm(task, dateKey)}
            />
          )}
          {view === 'calendar' && (
            <CalendarView
              tasks={tasks}
              goals={goals}
              onOpenTaskForm={(task, dateKey) => openTaskForm(task, dateKey)}
              onOpenDay={openDay}
            />
          )}
          {view === 'tasks' && <TasksView tasks={tasks} goals={goals} onOpenTaskForm={openTaskForm} />}
          {view === 'goals' && (
            <GoalsView goals={goals} tasks={tasks} onOpenGoalForm={(goal) => setGoalForm({ open: true, goal: goal ?? null })} />
          )}
          {view === 'ai' && (
            <Suspense fallback={<Spinner label="جاري تحميل المساعد الذكي..." />}>
              <AIView tasks={tasks} goals={goals} />
            </Suspense>
          )}
          {view === 'settings' && (
            <SettingsView
              theme={theme}
              onThemeChange={setTheme}
              tasks={tasks}
              goals={goals}
              onDataCleared={() => undefined}
            />
          )}
        </main>
      </div>

      <TaskFormModal
        open={taskForm.open}
        onClose={() => setTaskForm({ open: false, task: null })}
        initial={taskForm.task}
        defaultDate={taskForm.dateKey ? parseDateKey(taskForm.dateKey) : undefined}
        goals={goals}
      />
      <GoalFormModal open={goalForm.open} onClose={() => setGoalForm({ open: false, goal: null })} initial={goalForm.goal} />

      <Toasts />
    </div>
  );
}
