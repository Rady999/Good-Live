import { useEffect, useMemo, useState } from 'react';
import { Clock, Repeat, Save, Sparkles, Target } from 'lucide-react';
import type { Goal, Priority, Recurrence, Task } from '../lib/types';
import {
  ARABIC_MONTHS,
  CATEGORIES,
  MAX_YEAR,
  MIN_YEAR,
  PRIORITIES,
  RECURRENCE_LABELS,
  todayParts,
} from '../lib/constants';
import { daysInMonth, defaultTaskInput } from '../lib/taskUtils';
import { Field, Modal, toast } from './ui';
import { store } from '../lib/store';

export default function TaskFormModal({
  open,
  onClose,
  initial,
  defaultDate,
  goals,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Task | null;
  defaultDate?: { day: number; month: number; year: number };
  goals: Goal[];
}): React.JSX.Element {
  const t = todayParts();
  const defaults = initial
    ? {
        title: initial.title,
        description: initial.description ?? '',
        day: initial.day,
        month: initial.month,
        year: initial.year,
        category: initial.category,
        priority: initial.priority,
        duration: initial.duration ?? 30,
        recurrence: initial.recurrence ?? ('none' as Recurrence),
        goalId: initial.goalId ?? '',
      }
    : {
        ...defaultTaskInput({
          day: defaultDate?.day ?? t.day,
          month: defaultDate?.month ?? t.month,
          year: defaultDate?.year ?? t.year,
        }),
        goalId: '',
      };

  const [title, setTitle] = useState(defaults.title);
  const [description, setDescription] = useState(defaults.description);
  const [day, setDay] = useState(defaults.day);
  const [month, setMonth] = useState(defaults.month);
  const [year, setYear] = useState(defaults.year);
  const [category, setCategory] = useState(defaults.category);
  const [priority, setPriority] = useState<Priority>(defaults.priority);
  const [duration, setDuration] = useState<number>(defaults.duration);
  const [recurrence, setRecurrence] = useState<Recurrence>(defaults.recurrence);
  const [goalId, setGoalId] = useState(defaults.goalId);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const d = initial
      ? {
          title: initial.title,
          description: initial.description ?? '',
          day: initial.day,
          month: initial.month,
          year: initial.year,
          category: initial.category,
          priority: initial.priority,
          duration: initial.duration ?? 30,
          recurrence: initial.recurrence ?? ('none' as Recurrence),
          goalId: initial.goalId ?? '',
        }
      : {
          ...defaultTaskInput({
            day: defaultDate?.day ?? t.day,
            month: defaultDate?.month ?? t.month,
            year: defaultDate?.year ?? t.year,
          }),
          goalId: '',
        };
    setTitle(d.title);
    setDescription(d.description);
    setDay(d.day);
    setMonth(d.month);
    setYear(d.year);
    setCategory(d.category);
    setPriority(d.priority);
    setDuration(d.duration);
    setRecurrence(d.recurrence);
    setGoalId(d.goalId);
  }, [open, initial, defaultDate]);

  const maxDay = useMemo(() => daysInMonth(year, month), [year, month]);
  const safeDay = Math.min(day, maxDay);

  const yearOptions = useMemo(() => {
    const out: number[] = [];
    for (let y = MIN_YEAR; y <= MAX_YEAR; y++) out.push(y);
    return out;
  }, []);

  async function submit(): Promise<void> {
    if (!title.trim()) {
      toast('error', 'يرجى إدخال عنوان المهمة.');
      return;
    }
    setBusy(true);
    try {
      if (initial) {
        await store.updateTask(initial.id, {
          title: title.trim(),
          description: description.trim() || undefined,
          day: safeDay,
          month,
          year,
          category,
          priority,
          duration: duration || undefined,
          recurrence,
          goalId: goalId || undefined,
        });
        toast('success', 'تم تحديث المهمة بنجاح ✓');
      } else {
        await store.addTask({
          title: title.trim(),
          description: description.trim() || undefined,
          day: safeDay,
          month,
          year,
          category,
          priority,
          duration: duration || undefined,
          recurrence,
          goalId: goalId || undefined,
          completed: false,
          completedAt: null,
        });
        toast('success', recurrence !== 'none' ? 'تمت إضافة المهمة المتكررة ✓' : 'تمت إضافة المهمة ✓');
      }
      onClose();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'حدث خطأ أثناء الحفظ.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'تعديل المهمة' : 'إضافة مهمة جديدة'} wide>
      <div className="space-y-4">
        <Field label="عنوان المهمة *">
          <input
            autoFocus
            className="input"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: مراجعة درس الرياضيات"
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </Field>

        <Field label="الوصف" hint="اختياري — حتى 1000 حرف">
          <textarea
            className="input min-h-[80px] resize-y"
            value={description}
            maxLength={1000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="تفاصيل إضافية عن المهمة..."
          />
        </Field>

        <div className="grid grid-cols-3 gap-3">
          <Field label="اليوم">
            <select className="input" value={safeDay} onChange={(e) => setDay(Number(e.target.value))}>
              {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
          <Field label="الشهر">
            <select className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {ARABIC_MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label="السنة">
            <select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="التصنيف">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`chip ${c.color} ${
                  category === c.id
                    ? 'ring-2 ring-primary-500 ring-offset-1 dark:ring-offset-night-900'
                    : 'opacity-60 hover:opacity-100'
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="الأولوية">
            <div className="flex gap-1.5">
              {PRIORITIES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPriority(p.id)}
                  className={`chip flex-1 justify-center ${
                    priority === p.id
                      ? 'bg-primary-50 text-primary-700 ring-2 ring-primary-500 dark:bg-primary-500/15 dark:text-primary-200'
                      : 'bg-surface-100 text-slate-600 hover:bg-surface-200 dark:bg-white/8 dark:text-slate-300'
                  }`}
                >
                  {p.emoji} {p.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="المدة المتوقعة (دقيقة)">
            <div className="relative">
              <Clock className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                min={5}
                max={1440}
                step={5}
                className="input pr-9"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>
          </Field>
        </div>

        <Field label="التكرار">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(RECURRENCE_LABELS) as Recurrence[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRecurrence(r)}
                className={`chip ${
                  recurrence === r
                    ? 'bg-primary-50 text-primary-700 ring-2 ring-primary-500 dark:bg-primary-500/15 dark:text-primary-200'
                    : 'bg-surface-100 text-slate-600 hover:bg-surface-200 dark:bg-white/8 dark:text-slate-300'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                {RECURRENCE_LABELS[r]}
              </button>
            ))}
          </div>
          {recurrence !== 'none' && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-300">
              <Sparkles className="h-3.5 w-3.5" />
              سيتم إنشاء المهمة تلقائيًا لكل يوم من هذا التاريخ حتى اليوم الحالي.
            </p>
          )}
        </Field>

        <Field label="ربط بهدف (اختياري)">
          <div className="relative">
            <Target className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select className="input pr-9" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
              <option value="">بدون هدف</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.icon ?? '🎯'} {g.title}
                </option>
              ))}
            </select>
          </div>
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-ghost" onClick={onClose}>
            إلغاء
          </button>
          <button className="btn-primary" onClick={submit} disabled={busy}>
            <Save className="h-4 w-4" />
            {busy ? 'جاري الحفظ...' : initial ? 'حفظ التعديلات' : 'إضافة المهمة'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
