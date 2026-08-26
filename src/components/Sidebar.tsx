import {
  CalendarDays,
  Cloud,
  CloudOff,
  LayoutDashboard,
  ListTodo,
  Settings,
  Sparkles,
  Sun,
  Target,
  X,
} from 'lucide-react';
import type { ViewKey } from '../lib/types';
import { store } from '../lib/store';
import { toast } from './ui';

const NAV: { key: ViewKey; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'لوحة التحكم', icon: <LayoutDashboard className="h-5 w-5" /> },
  { key: 'day', label: 'اليوم', icon: <Sun className="h-5 w-5" /> },
  { key: 'calendar', label: 'التقويم', icon: <CalendarDays className="h-5 w-5" /> },
  { key: 'tasks', label: 'المهام', icon: <ListTodo className="h-5 w-5" /> },
  { key: 'goals', label: 'الأهداف', icon: <Target className="h-5 w-5" /> },
  { key: 'ai', label: 'المساعد الذكي', icon: <Sparkles className="h-5 w-5" /> },
  { key: 'settings', label: 'الإعدادات', icon: <Settings className="h-5 w-5" /> },
];

export default function Sidebar({
  view,
  onNavigate,
  open,
  onClose,
  taskCount,
}: {
  view: ViewKey;
  onNavigate: (v: ViewKey) => void;
  open: boolean;
  onClose: () => void;
  taskCount: number;
}): React.JSX.Element {
  const mode = store.mode;
  const user = store.user;

  return (
    <>
      {/* Mobile overlay */}
      {open && <div className="fixed inset-0 z-40 bg-night-950/50 backdrop-blur-sm lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-surface-200 bg-white transition-transform duration-300 lg:translate-x-0 dark:border-white/8 dark:bg-night-850 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-lg shadow-md">
              📋
            </div>
            <div>
              <h1 className="text-base font-black text-slate-800 dark:text-slate-100">نظّم حياتي</h1>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">منظم المهام اليومي والشهري</p>
            </div>
          </div>
          <button className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-100 lg:hidden dark:hover:bg-white/10" onClick={onClose} aria-label="إغلاق القائمة">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {NAV.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                onNavigate(item.key);
                onClose();
              }}
              className={`focus-ring flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                view === item.key
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'text-slate-500 hover:bg-surface-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/8 dark:hover:text-slate-200'
              }`}
            >
              {item.icon}
              <span className="flex-1 text-right">{item.label}</span>
              {item.key === 'tasks' && taskCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                    view === 'tasks' ? 'bg-white/25 text-white' : 'bg-primary-100 text-primary-600 dark:bg-primary-500/20 dark:text-primary-300'
                  }`}
                >
                  {taskCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Sync status + user */}
        <div className="border-t border-surface-200 p-4 dark:border-white/8">
          <div className="mb-3 flex items-center justify-between rounded-xl bg-surface-50 px-3 py-2 text-[11px] font-bold text-slate-500 dark:bg-white/5 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              {mode === 'firebase' ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-emerald-500" /> سحابي
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-amber-500" /> محلي
                </>
              )}
            </span>
            <span className="truncate max-w-[130px]">{user?.name ?? 'بدون حساب'}</span>
          </div>
          <button
            onClick={() => {
              onNavigate('settings');
              onClose();
              if (!user && mode === 'local') toast('info', 'سجّل الدخول من الإعدادات للمزامنة السحابية');
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-400 transition hover:text-primary-600 dark:hover:text-primary-300"
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />
            ) : (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-primary-600 dark:bg-primary-500/20 dark:text-primary-300">
                <span className="text-[10px]">{user ? user.name?.[0] : '؟'}</span>
              </div>
            )}
            {user ? user.email ?? user.name : 'تسجيل الدخول لمزامنة بياناتك'}
          </button>
        </div>
      </aside>
    </>
  );
}
