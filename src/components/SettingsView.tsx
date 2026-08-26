import { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FileUp,
  HardDrive,
  KeyRound,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
} from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { getGeminiApiKey, setGeminiApiKey, clearGeminiApiKey } from '../lib/gemini';
import { ConfirmDialog, toast } from './ui';
import { store } from '../lib/store';

export type ThemePref = 'light' | 'dark' | 'system';

export default function SettingsView({
  theme,
  onThemeChange,
  tasks,
  goals,
  onDataCleared,
}: {
  theme: ThemePref;
  onThemeChange: (t: ThemePref) => void;
  tasks: Task[];
  goals: Goal[];
  onDataCleared: () => void;
}): React.JSX.Element {
  const [key, setKey] = useState(getGeminiApiKey() ?? '');
  const [savedKey, setSavedKey] = useState(getGeminiApiKey());
  const [confirmClear, setConfirmClear] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const user = store.user;
  const mode = store.mode;

  function saveKey(): void {
    if (!key.trim()) {
      clearGeminiApiKey();
      setSavedKey(null);
      toast('info', 'تم إزالة مفتاح Gemini.');
      return;
    }
    setGeminiApiKey(key);
    setSavedKey(key.trim());
    toast('success', 'تم حفظ مفتاح Gemini ✓');
  }

  async function login(): Promise<void> {
    setAuthBusy(true);
    try {
      await store.login();
      toast('success', 'تم تسجيل الدخول ومزامنة بياناتك ✓');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'فشل تسجيل الدخول. قد تكون النوافذ المنبثقة محظورة.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout(): Promise<void> {
    setAuthBusy(true);
    try {
      await store.logout();
      toast('info', 'تم تسجيل الخروج. يعمل التطبيق الآن بالوضع المحلي.');
    } finally {
      setAuthBusy(false);
    }
  }

  function exportAll(): void {
    const blob = new Blob([JSON.stringify({ tasks, goals }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nazzim-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('success', 'تم إنشاء نسخة احتياطية ✓');
  }

  function importAll(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const importedTasks: Task[] = Array.isArray(parsed.tasks) ? parsed.tasks : [];
        const importedGoals: Goal[] = Array.isArray(parsed.goals) ? parsed.goals : [];
        void importedGoals;
        let count = 0;
        for (const item of importedTasks as Partial<Task>[]) {
          if (!item.title || !item.day || !item.month || !item.year) continue;
          store
            .addTask({
              title: String(item.title).slice(0, 200),
              description: item.description ? String(item.description).slice(0, 1000) : undefined,
              day: Number(item.day),
              month: Number(item.month),
              year: Number(item.year),
              category: typeof item.category === 'string' ? item.category : 'other',
              priority: item.priority === 'high' || item.priority === 'medium' || item.priority === 'low' ? item.priority : 'medium',
              duration: typeof item.duration === 'number' ? item.duration : undefined,
              goalId: item.goalId,
              completed: Boolean(item.completed),
              completedAt: typeof item.completedAt === 'string' ? item.completedAt : null,
            })
            .then(() => count++)
            .catch(() => undefined);
        }
        setTimeout(() => toast('success', `تم استيراد ${count} مهام ✓`), 600);
      } catch {
        toast('error', 'ملف غير صالح.');
      }
    };
    reader.readAsText(file);
  }

  async function clearAll(): Promise<void> {
    for (const t of tasks) {
      try {
        await store.deleteTask(t.id);
      } catch {
        /* ignore */
      }
    }
    for (const g of goals) {
      try {
        await store.deleteGoal(g.id);
      } catch {
        /* ignore */
      }
    }
    setConfirmClear(false);
    onDataCleared();
    toast('info', 'تم مسح جميع البيانات.');
  }

  return (
    <div className="anim-fade-up mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">الإعدادات</h1>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">تخصيص المظهر، المزامنة، والبيانات</p>
      </div>

      {/* Theme */}
      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-700 dark:text-slate-200">
          <Moon className="h-4 w-4 text-primary-500" /> المظهر
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['light', 'فاتح', <Sun key="s" className="h-4 w-4" />],
              ['dark', 'داكن', <Moon key="m" className="h-4 w-4" />],
              ['system', 'تلقائي', <HardDrive key="h" className="h-4 w-4" />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              onClick={() => onThemeChange(id)}
              className={`flex flex-col items-center gap-1.5 rounded-xl border-2 py-3.5 text-xs font-bold transition ${
                theme === id
                  ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-200'
                  : 'border-surface-200 text-slate-500 hover:border-surface-300 dark:border-white/10 dark:text-slate-400'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Gemini key */}
      <section className="card p-5">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-extrabold text-slate-700 dark:text-slate-200">
          <KeyRound className="h-4 w-4 text-primary-500" /> مفتاح Gemini API
        </h2>
        <p className="mb-3 text-xs leading-6 text-slate-500 dark:text-slate-400">
          يستخدم المساعد الذكي والاقتراحات والتقارير هذا المفتاح. احصل عليه مجانًا من{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="font-bold text-primary-600 underline dark:text-primary-300">
            AI Studio
          </a>
          . يُخزَّن المفتاح محليًا في متصفحك فقط.
        </p>
        <div className="flex gap-2">
          <input
            className="input font-mono text-xs"
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="AIza..."
            dir="ltr"
          />
          <button className="btn-primary shrink-0" onClick={saveKey}>
            حفظ
          </button>
        </div>
        {savedKey ? (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" /> مفتاح مفعّل: {savedKey.slice(0, 8)}...
          </p>
        ) : (
          <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">لا يوجد مفتاح محفوظ.</p>
        )}
      </section>

      {/* Account & sync */}
      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-700 dark:text-slate-200">
          {mode === 'firebase' ? <Cloud className="h-4 w-4 text-primary-500" /> : <CloudOff className="h-4 w-4 text-slate-400" />}
          الحساب والمزامنة
        </h2>
        {user ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="h-11 w-11 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-100 text-primary-600 dark:bg-primary-500/20 dark:text-primary-300">
                  <UserRound className="h-5 w-5" />
                </div>
              )}
              <div>
                <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">{user.name ?? 'مستخدم'}</p>
                <p className="text-xs text-slate-400" dir="ltr">{user.email}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <Cloud className="h-3 w-3" /> متصل — مزامنة سحابية نشطة
                </p>
              </div>
            </div>
            <button className="btn-ghost" onClick={logout} disabled={authBusy}>
              <LogOut className="h-4 w-4" /> {authBusy ? 'جاري...' : 'تسجيل الخروج'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">الوضع المحلي — بياناتك على هذا الجهاز فقط</p>
              <p className="text-xs leading-6 text-slate-400 dark:text-slate-500">
                سجّل الدخول بحساب Google لمزامنة مهامك وأهدافك عبر الأجهزة مع حماية Firestore.
              </p>
            </div>
            <button className="btn-primary" onClick={login} disabled={authBusy}>
              <Cloud className="h-4 w-4" /> {authBusy ? 'جاري...' : 'تسجيل الدخول بـ Google'}
            </button>
          </div>
        )}
      </section>

      {/* Data */}
      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-700 dark:text-slate-200">
          <HardDrive className="h-4 w-4 text-primary-500" /> البيانات
        </h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportAll}>
            <Download className="h-4 w-4" /> نسخة احتياطية
          </button>
          <label className="btn-ghost cursor-pointer">
            <FileUp className="h-4 w-4" /> استعادة نسخة
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importAll(f);
                e.target.value = '';
              }}
            />
          </label>
          <button className="btn-ghost !text-rose-600 dark:!text-rose-400" onClick={() => setConfirmClear(true)}>
            <Trash2 className="h-4 w-4" /> مسح كل البيانات
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
          {tasks.length} مهمة • {goals.length} هدف • الحالة: {mode === 'firebase' ? 'سحابي (Firestore)' : 'محلي (المتصفح)'}
        </p>
      </section>

      <p className="pb-4 text-center text-[11px] text-slate-400 dark:text-slate-500">
        نظّم حياتي v1.0 — يحترم خصوصيتك: في الوضع المحلي لا تغادر بياناتك جهازك أبدًا.
      </p>

      <ConfirmDialog
        open={confirmClear}
        title="مسح كل البيانات"
        message="سيتم حذف جميع المهام والأهداف نهائيًا. أنصحك بعمل نسخة احتياطية أولًا. هل أنت متأكد؟"
        confirmLabel="مسح الكل"
        onConfirm={clearAll}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
