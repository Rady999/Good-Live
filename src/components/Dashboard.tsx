import { useMemo } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Flame,
  ListTodo,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { ARABIC_MONTHS, formatArabicDate, getCategory, getPriority, isToday, todayKey, todayParts } from '../lib/constants';
import { ProgressBar, EmptyState, getBarColor } from './ui';
import TaskCard from './TaskCard';
import { toast } from './ui';
import { store } from '../lib/store';

export default function Dashboard({
  tasks,
  goals,
  onOpenTaskForm,
  onOpenGoalForm,
  onOpenDay,
  onOpenAI,
}: {
  tasks: Task[];
  goals: Goal[];
  onOpenTaskForm: (task?: Task | null, dateKey?: string) => void;
  onOpenGoalForm: () => void;
  onOpenDay: (dateKey: string) => void;
  onOpenAI: () => void;
}): React.JSX.Element {
  const t = todayParts();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'صباح الخير' : hour < 18 ? 'مساء الخير' : 'مساء النور';
  const todayKeyStr = todayKey();

  const todayTasks = useMemo(() => tasks.filter((x) => isToday(x)), [tasks]);
  const todayDone = todayTasks.filter((x) => x.completed).length;
  const todayPct = todayTasks.length ? Math.round((todayDone / todayTasks.length) * 100) : 0;

  const monthTasks = useMemo(
    () => tasks.filter((x) => x.month === t.month && x.year === t.year),
    [tasks, t],
  );
  const monthDone = monthTasks.filter((x) => x.completed).length;
  const monthPct = monthTasks.length ? Math.round((monthDone / monthTasks.length) * 100) : 0;

  const highPending = useMemo(
    () => tasks.filter((x) => !x.completed && x.priority === 'high' && x.month === t.month && x.year === t.year).length,
    [tasks, t],
  );

  const weekStats = useMemo(() => {
    const out: { label: string; pct: number; done: number; total: number }[] = [];
    const dayNames = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const list = tasks.filter((x) => x.year === d.getFullYear() && x.month === d.getMonth() + 1 && x.day === d.getDate());
      const done = list.filter((x) => x.completed).length;
      out.push({
        label: dayNames[d.getDay()],
        pct: list.length ? Math.round((done / list.length) * 100) : 0,
        done,
        total: list.length,
      });
    }
    return out;
  }, [tasks]);

  const upcoming = useMemo(() => {
    const nowD = new Date();
    nowD.setHours(0, 0, 0, 0);
    const end = new Date(nowD);
    end.setDate(end.getDate() + 7);
    return tasks
      .filter((x) => {
        const d = new Date(x.year, x.month - 1, x.day);
        return d >= nowD && d < end && !x.completed;
      })
      .sort((a, b) => a.day - b.day || a.month - b.month)
      .slice(0, 4);
  }, [tasks]);

  const activeGoals = useMemo(() => goals.filter((g) => !g.completed).slice(0, 3), [goals]);

  function toggleTask(task: Task, completed: boolean): void {
    store.toggleTask(task, completed).then(
      () => {},
      (e) => toast('error', e.message),
    );
  }

  return (
    <div className="anim-fade-up space-y-5">
      {/* Greeting + quick actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">
            {greeting} 👋
          </h1>
          <p className="mt-0.5 text-sm font-semibold text-slate-500 dark:text-slate-400">
            {formatArabicDate(new Date())}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary" onClick={() => onOpenTaskForm()}>
            <Plus className="h-4 w-4" />
            مهمة جديدة
          </button>
          <button className="btn-ghost" onClick={onOpenAI}>
            <Sparkles className="h-4 w-4 text-primary-500" />
            المساعد الذكي
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />}
          label="إنجاز اليوم"
          value={`${todayPct}%`}
          sub={`${todayDone}/${todayTasks.length} مهام`}
          bar={todayPct}
          barColor={getBarColor(todayPct)}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5 text-primary-500" />}
          label={`إنجاز ${ARABIC_MONTHS[t.month - 1]}`}
          value={`${monthPct}%`}
          sub={`${monthDone}/${monthTasks.length} مهام`}
          bar={monthPct}
          barColor={getBarColor(monthPct)}
        />
        <StatCard
          icon={<Flame className="h-5 w-5 text-amber-500" />}
          label="مهام عاجلة معلقة"
          value={String(highPending)}
          sub="أولوية عالية هذا الشهر"
        />
        <StatCard
          icon={<Target className="h-5 w-5 text-rose-500" />}
          label="الأهداف"
          value={String(goals.length)}
          sub={`${goals.filter((g) => g.completed).length} مكتمل`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Today's tasks */}
        <div className="space-y-3 lg:col-span-2">
          <SectionHeader
            title="مهام اليوم"
            subtitle={`${todayDone} من ${todayTasks.length} منجزة`}
            action={
              <button
                onClick={() => onOpenDay(todayKeyStr)}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 transition hover:text-primary-700 dark:text-primary-300"
              >
                عرض كل اليوم <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            }
          />
          {todayTasks.length === 0 ? (
            <EmptyState
              emoji="🌤️"
              title="لا توجد مهام لهذا اليوم"
              subtitle="ابدأ يومك بإضافة مهمة أو اطلب من المساعد الذكي اقتراح مهام مناسبة."
              action={
                <button className="btn-primary" onClick={() => onOpenTaskForm()}>
                  <Plus className="h-4 w-4" /> إضافة مهمة
                </button>
              }
            />
          ) : (
            <div className="space-y-2">
              {todayTasks
                .sort((a, b) => Number(a.completed) - Number(b.completed))
                .slice(0, 5)
                .map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    goal={goals.find((g) => g.id === task.goalId)}
                    onToggle={toggleTask}
                    onEdit={() => onOpenTaskForm(task)}
                    onDelete={(x) =>
                      store.deleteTask(x.id).catch((e) => toast('error', e.message))
                    }
                  />
                ))}
              {todayTasks.length > 5 && (
                <button
                  onClick={() => onOpenDay(todayKeyStr)}
                  className="w-full rounded-xl border border-dashed border-surface-300 py-2.5 text-sm font-bold text-slate-500 transition hover:bg-surface-50 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5"
                >
                  عرض {todayTasks.length - 5} مهام إضافية...
                </button>
              )}
            </div>
          )}
        </div>

        {/* Side column */}
        <div className="space-y-5">
          {/* Week chart */}
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-200">إنجازات آخر ٧ أيام</h3>
              <TrendingUp className="h-4 w-4 text-primary-500" />
            </div>
            <div className="flex h-24 items-end justify-between gap-1.5">
              {weekStats.map((s, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">{s.pct > 0 ? `${s.pct}%` : ''}</span>
                  <div
                    className="w-full rounded-t-md transition-all duration-500"
                    style={{
                      height: `${Math.max(4, s.pct)}%`,
                      backgroundColor: s.total === 0 ? 'rgb(148 163 184 / 0.2)' : getBarColor(s.pct),
                    }}
                    title={`${s.label}: ${s.done}/${s.total}`}
                  />
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Goals preview */}
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-200">أهدافي</h3>
              <button onClick={onOpenGoalForm} className="rounded-lg p-1 text-slate-400 transition hover:bg-surface-100 hover:text-primary-600 dark:hover:bg-white/10" aria-label="إضافة هدف">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {activeGoals.length === 0 ? (
              <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
                لا توجد أهداف نشطة. <button onClick={onOpenGoalForm} className="font-bold text-primary-600 dark:text-primary-300">أضف هدفك الأول</button>
              </p>
            ) : (
              <div className="space-y-3">
                {activeGoals.map((g) => {
                  const linked = tasks.filter((x) => x.goalId === g.id);
                  const pct = linked.length ? Math.round((linked.filter((x) => x.completed).length / linked.length) * 100) : 0;
                  return (
                    <div key={g.id}>
                      <div className="mb-1 flex items-center justify-between text-xs font-bold">
                        <span className="truncate text-slate-600 dark:text-slate-300">
                          {g.icon ?? '🎯'} {g.title}
                        </span>
                        <span className="text-primary-600 dark:text-primary-300">{pct}%</span>
                      </div>
                      <ProgressBar percent={pct} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming */}
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-200">قادم الأسبوع</h3>
              <ListTodo className="h-4 w-4 text-slate-400" />
            </div>
            {upcoming.length === 0 ? (
              <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">لا توجد مهام مجدولة للأسبوع القادم. 🎉</p>
            ) : (
              <div className="space-y-2">
                {upcoming.map((task) => {
                  const cat = getCategory(task.category);
                  const prio = getPriority(task.priority);
                  return (
                    <button
                      key={task.id}
                      onClick={() => onOpenDay(`${task.year}-${String(task.month).padStart(2, '0')}-${String(task.day).padStart(2, '0')}`)}
                      className="flex w-full items-center gap-2 rounded-xl p-1.5 text-right transition hover:bg-surface-50 dark:hover:bg-white/5"
                    >
                      <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600" />
                      <span className="min-w-0 flex-1 truncate text-xs font-bold text-slate-600 dark:text-slate-300">{task.title}</span>
                      <span className="text-[10px] font-bold text-slate-400">{task.day}/{task.month}</span>
                      <span className={`text-[10px] font-bold ${prio.color}`}>{prio.emoji}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${cat.color}`}>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  bar,
  barColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  bar?: number;
  barColor?: string;
}): React.JSX.Element {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">{label}</span>
        {icon}
      </div>
      <div className="mt-1.5 text-2xl font-black text-slate-800 dark:text-slate-100">{value}</div>
      <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500">{sub}</div>
      {bar !== undefined && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-200 dark:bg-white/10">
          <div className={`h-full rounded-full transition-all duration-500 ${barColor ?? ''}`} style={{ width: `${bar}%` }} />
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{title}</h2>
        {subtitle && <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
