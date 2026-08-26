import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import type { Goal } from '../lib/types';
import { GOAL_COLORS, GOAL_ICONS, MAX_YEAR, MIN_YEAR } from '../lib/constants';
import { Field, Modal, toast } from './ui';
import { store } from '../lib/store';

export default function GoalFormModal({
  open,
  onClose,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Goal | null;
}): React.JSX.Element {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0].id);
  const [icon, setIcon] = useState(GOAL_ICONS[0]);
  const [targetYear, setTargetYear] = useState(new Date().getFullYear());
  const [targetMonth, setTargetMonth] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const year = new Date().getFullYear();
    if (initial) {
      setTitle(initial.title);
      setDescription(initial.description ?? '');
      setColor(initial.color && GOAL_COLORS.some((c) => c.id === initial.color) ? initial.color : GOAL_COLORS[0].id);
      setIcon(initial.icon ?? GOAL_ICONS[0]);
      if (initial.targetDate) {
        const d = new Date(initial.targetDate);
        setTargetYear(d.getFullYear());
        setTargetMonth(String(d.getMonth() + 1));
      } else {
        setTargetYear(year);
        setTargetMonth('');
      }
    } else {
      setTitle('');
      setDescription('');
      setColor(GOAL_COLORS[0].id);
      setIcon(GOAL_ICONS[0]);
      setTargetYear(year);
      setTargetMonth('');
    }
  }, [open, initial]);

  const yearOptions: number[] = [];
  for (let y = MIN_YEAR; y <= MAX_YEAR; y++) yearOptions.push(y);

  async function submit(): Promise<void> {
    if (!title.trim()) {
      toast('error', 'يرجى إدخال اسم الهدف.');
      return;
    }
    setBusy(true);
    try {
      const targetDate = targetMonth ? `${targetYear}-${String(Number(targetMonth)).padStart(2, '0')}-01` : undefined;
      if (initial) {
        await store.updateGoal(initial.id, {
          title: title.trim(),
          description: description.trim() || undefined,
          color,
          icon,
          targetDate,
        });
        toast('success', 'تم تحديث الهدف ✓');
      } else {
        await store.addGoal({
          title: title.trim(),
          description: description.trim() || undefined,
          color,
          icon,
          targetDate,
          completed: false,
        });
        toast('success', 'تمت إضافة الهدف ✓');
      }
      onClose();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'حدث خطأ أثناء الحفظ.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'تعديل الهدف' : 'إضافة هدف جديد'}>
      <div className="space-y-4">
        <Field label="اسم الهدف *">
          <input
            autoFocus
            className="input"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: إتقان اللغة الإنجليزية"
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </Field>

        <Field label="الوصف" hint="اختياري">
          <textarea
            className="input min-h-[70px] resize-y"
            value={description}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="لماذا تريد تحقيق هذا الهدف؟"
          />
        </Field>

        <Field label="الرمز">
          <div className="flex flex-wrap gap-1.5">
            {GOAL_ICONS.map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => setIcon(ic)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl transition ${
                  icon === ic
                    ? 'bg-primary-50 ring-2 ring-primary-500 dark:bg-primary-500/20'
                    : 'bg-surface-100 hover:bg-surface-200 dark:bg-white/8 dark:hover:bg-white/12'
                }`}
              >
                {ic}
              </button>
            ))}
          </div>
        </Field>

        <Field label="اللون">
          <div className="flex gap-2">
            {GOAL_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setColor(c.id)}
                aria-label={`لون ${c.id}`}
                className={`h-9 w-9 rounded-full transition ${
                  color === c.id ? 'scale-110 ring-2 ring-slate-700 ring-offset-2 dark:ring-white dark:ring-offset-night-900' : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="سنة الاستهداف">
            <select className="input" value={targetYear} onChange={(e) => setTargetYear(Number(e.target.value))}>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </Field>
          <Field label="الشهر" hint="اختياري">
            <select className="input" value={targetMonth} onChange={(e) => setTargetMonth(e.target.value)}>
              <option value="">غير محدد</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-ghost" onClick={onClose}>
            إلغاء
          </button>
          <button className="btn-primary" onClick={submit} disabled={busy}>
            <Save className="h-4 w-4" />
            {busy ? 'جاري الحفظ...' : initial ? 'حفظ التعديلات' : 'إضافة الهدف'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
