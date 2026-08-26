import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Lightbulb, ListPlus, Loader2, Plus, Sparkles, X } from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { ARABIC_MONTHS, formatArabicDate, getCategory, keyToDate, taskKey, todayKey, todayParts } from '../lib/constants';
import { parseDateKey } from '../lib/taskUtils';
import { EmptyState, ProgressBar, toast } from './ui';
import TaskCard from './TaskCard';
import { generateDayPlan, suggestTasksForDate } from '../lib/gemini';
import { store } from '../lib/store';

interface Suggestion {
  title: string;
  description?: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  duration?: number;
  busy: boolean;
}

export default function DayView({
  dateKey,
  tasks,
  goals,
  onChangeDate,
  onOpenTaskForm,
}: {
  dateKey: string;
  tasks: Task[];
  goals: Goal[];
  onChangeDate: (key: string) => void;
  onOpenTaskForm: (task?: Task, dateKey?: string) => void;
}): React.JSX.Element {
  const parts = parseDateKey(dateKey);
  const date = keyToDate(dateKey);
  const isTodayKey = dateKey === todayKey();

  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [plan, setPlan] = useState<{ time: string; title: string; note?: string }[] | null>(null);
  const [planning, setPlanning] = useState(false);

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((x) => x.day === parts.day && x.month === parts.month && x.year === parts.year)
        .sort((a, b) => {
          const p = { high: 0, medium: 1, low: 2 };
          return p[a.priority] - p[b.priority] || a.createdAt.localeCompare(b.createdAt);
        }),
    [tasks, parts],
  );

  const filtered = useMemo(() => {
    if (filter === 'pending') return dayTasks.filter((t) => !t.completed);
    if (filter === 'done') return dayTasks.filter((t) => t.completed);
    return dayTasks;
  }, [dayTasks, filter]);

  const done = dayTasks.filter((t) => t.completed).length;
  const pct = dayTasks.length ? Math.round((done / dayTasks.length) * 100) : 0;
  const totalMinutes = dayTasks.filter((t) => !t.completed).reduce((s, t) => s + (t.duration ?? 0), 0);

  function shiftDay(delta: number): void {
    const d = new Date(date);
    d.setDate(d.getDate() + delta);
    onChangeDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  }

  async function runSuggestions(): Promise<void> {
    setSuggesting(true);
    try {
      const list = await suggestTasksForDate(dateKey, dayTasks, goals);
      setSuggestions(
        list.map((s) => ({
          title: s.title,
          description: s.description,
          category: s.category ?? 'other',
          priority: s.priority ?? 'medium',
          duration: s.duration,
          busy: false,
        })),
      );
      setPlan(null);
      if (list.length === 0) toast('info', 'لم يجد المساعد اقتراحات، جرّب مرة أخرى.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'تعذر جلب الاقتراحات.');
    } finally {
      setSuggesting(false);
    }
  }

  async function addSuggestion(s: Suggestion): Promise<void> {
    s.busy = true;
    try {
      await store.addTask({
        title: s.title,
        description: s.description,
        category: s.category,
        priority: s.priority,
        duration: s.duration,
        day: parts.day,
        month: parts.month,
        year: parts.year,
        completed: false,
        completedAt: null,
      });
      setSuggestions((cur) => (cur ? cur.filter((x) => x !== s) : cur));
      toast('success', 'تمت إضافة المهمة المقترحة ✓');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'تعذر إضافة المهمة.');
      s.busy = false;
    }
  }

  async function addAllSuggestions(): Promise<void> {
    if (!suggestions) return;
    let ok = 0;
    for (const s of suggestions) {
      try {
        await store.addTask({
          title: s.title,
          description: s.description,
          category: s.category,
          priority: s.priority,
          duration: s.duration,
          day: parts.day,
          month: parts.month,
          year: parts.year,
          completed: false,
          completedAt: null,
        });
        ok++;
      } catch (e) {
        toast('error', e instanceof Error ? e.message : 'فشل إضافة بعض الاقتراحات.');
        break;
      }
    }
    if (ok > 0) {
      setSuggestions(null);
      toast('success', `تمت إضافة ${ok} مهام ✓`);
    }
  }

  async function runPlan(): Promise<void> {
    setPlanning(true);
    try {
      const items = await generateDayPlan(dateKey, dayTasks, goals);
      setPlan(items);
      setSuggestions(null);
      if (items.length === 0) toast('info', 'لم يتمكن المساعد من توليد خطة، حاول مجددًا.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'تعذر توليد الخطة.');
    } finally {
      setPlanning(false);
    }
  }

  function toggleTask(task: Task, completed: boolean): void {
    store.toggleTask(task, completed).catch((e) => toast('error', e.message));
  }

  return (
    <div className="anim-fade-up space-y-4">
      {/* Date navigation */}
      <div className="flex items-center justify-between">
        <button className="focus-ring rounded-xl border border-surface-200 p-2 text-slate-500 transition hover:bg-surface-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10" onClick={() => shiftDay(-1)} aria-label="اليوم السابق">
          <ChevronRight className="h-5 w-5" />
        </button>
        <div className="text-center">
          <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">
            {isTodayKey ? 'اليوم' : formatArabicDate(date).split('،')[0]}
          </h1>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">{formatArabicDate(date)}</p>
        </div>
        <button className="focus-ring rounded-xl border border-surface-200 p-2 text-slate-500 transition hover:bg-surface-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10" onClick={() => shiftDay(1)} aria-label="اليوم التالي">
          <ChevronLeft className="h-5 w-5" />
        </button>
      </div>

      {/* Summary */}
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-primary-50 dark:bg-primary-500/15">
            <span className="text-xl font-black text-primary-600 dark:text-primary-300">{parts.day}</span>
            <span className="text-[10px] font-bold text-primary-400">{ARABIC_MONTHS[parts.month - 1].slice(0, 6)}</span>
          </div>
          <div>
            <div className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
              {done} من {dayTasks.length} مهام منجزة ({pct}%)
            </div>
            <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              {totalMinutes > 0 ? `⏱️ ${totalMinutes} دقيقة عمل متبقية` : 'لا يوجد وقت مُقدّر متبقٍ'}
            </div>
          </div>
        </div>
        <ProgressBar percent={pct} className="sm:w-40" />
      </div>

      {/* AI actions */}
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost !text-primary-600 dark:!text-primary-300" onClick={runSuggestions} disabled={suggesting}>
          {suggesting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> جاري التفكير...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> اقتراحات ذكية
            </>
          )}
        </button>
        <button className="btn-ghost" onClick={runPlan} disabled={planning}>
          {planning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> جاري التخطيط...
            </>
          ) : (
            <>
              <Clock className="h-4 w-4" /> خطة اليوم
            </>
          )}
        </button>
        <div className="flex-1" />
        <button className="btn-primary" onClick={() => onOpenTaskForm(undefined, dateKey)}>
          <Plus className="h-4 w-4" /> إضافة مهمة
        </button>
      </div>

      {/* Suggestions panel */}
      {suggestions && (
        <div className="card border-primary-200 p-4 dark:border-primary-500/30">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-primary-700 dark:text-primary-200">
              <Lightbulb className="h-4 w-4" /> اقتراحات المساعد الذكي
            </h3>
            <div className="flex items-center gap-2">
              <button onClick={addAllSuggestions} className="text-xs font-bold text-primary-600 hover:underline dark:text-primary-300">
                إضافة الكل
              </button>
              <button onClick={() => setSuggestions(null)} className="rounded p-1 text-slate-400 hover:bg-surface-100 dark:hover:bg-white/10" aria-label="إغلاق">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="space-y-2">
            {suggestions.map((s, i) => {
              const cat = getCategory(s.category);
              return (
                <div key={i} className="flex items-center gap-3 rounded-xl border border-surface-200 p-3 dark:border-white/10">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{s.title}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] font-bold">
                      <span className={`rounded-full px-2 py-0.5 ${cat.color}`}>{cat.emoji} {cat.label}</span>
                      {s.duration ? <span className="text-slate-400">⏱️ {s.duration} د</span> : null}
                    </div>
                  </div>
                  <button className="btn-primary !px-3 !py-1.5 !text-xs" disabled={s.busy} onClick={() => addSuggestion(s)}>
                    <ListPlus className="h-4 w-4" />
                    {s.busy ? '...' : 'إضافة'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Plan panel */}
      {plan && (
        <div className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-700 dark:text-slate-200">
              <Clock className="h-4 w-4 text-primary-500" /> خطة اليوم المقترحة
            </h3>
            <button onClick={() => setPlan(null)} className="rounded p-1 text-slate-400 hover:bg-surface-100 dark:hover:bg-white/10" aria-label="إغلاق">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative space-y-0 border-r-2 border-surface-200 pr-4 dark:border-white/10">
            {plan.map((item, i) => (
              <div key={i} className="relative pb-4 last:pb-0">
                <span className="absolute top-1 -right-[21px] h-2.5 w-2.5 rounded-full bg-primary-500 ring-2 ring-white dark:ring-night-850" />
                <div className="text-xs font-black text-primary-600 dark:text-primary-300">{item.time}</div>
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">{item.title}</div>
                {item.note && <div className="text-xs text-slate-500 dark:text-slate-400">{item.note}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ['all', 'الكل'],
            ['pending', 'غير المنجزة'],
            ['done', 'المنجزة'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`chip ${filter === id ? 'bg-primary-600 text-white' : 'bg-surface-100 text-slate-500 hover:bg-surface-200 dark:bg-white/8 dark:text-slate-400 dark:hover:bg-white/12'}`}
          >
            {label}
          </button>
        ))}
        <div className="flex-1" />
        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400">
          <CalendarDays className="h-3.5 w-3.5" />
          {taskKey(parts)}
        </span>
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <EmptyState
          emoji={filter === 'done' ? '📭' : '🗒️'}
          title={filter === 'all' ? 'لا توجد مهام في هذا اليوم' : filter === 'done' ? 'لا توجد مهام منجزة' : 'كل المهام منجزة! 🎉'}
          subtitle="استخدم زر الإضافة أو اطلب اقتراحات من المساعد الذكي."
          action={
            <button className="btn-primary" onClick={() => onOpenTaskForm(undefined, dateKey)}>
              <Plus className="h-4 w-4" /> إضافة مهمة
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              goal={goals.find((g) => g.id === task.goalId)}
              onToggle={toggleTask}
              onEdit={(x) => onOpenTaskForm(x, dateKey)}
              onDelete={(x) => store.deleteTask(x.id).catch((e) => toast('error', e.message))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
