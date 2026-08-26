import { GoogleGenAI } from '@google/genai';
import type { Goal, Task } from './types';
import { getCategory, todayParts } from './constants';
import { parseDateKey } from './taskUtils';

const KEY_STORAGE = 'nazzim.geminiKey.v1';

export function getGeminiApiKey(): string | null {
  try {
    const stored = localStorage.getItem(KEY_STORAGE);
    if (stored && stored.trim()) return stored.trim();
  } catch {
    /* ignore */
  }
  const envKey =
    (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined) ||
    (import.meta.env?.GEMINI_API_KEY as string | undefined);
  return envKey?.trim() || null;
}

export function setGeminiApiKey(key: string): void {
  try {
    localStorage.setItem(KEY_STORAGE, key.trim());
  } catch {
    /* ignore */
  }
}

export function clearGeminiApiKey(): void {
  try {
    localStorage.removeItem(KEY_STORAGE);
  } catch {
    /* ignore */
  }
}

export class GeminiUnavailableError extends Error {
  constructor() {
    super('لا يوجد مفتاح Gemini. أضف المفتاح من صفحة الإعدادات لتفعيل المساعد الذكي.');
    this.name = 'GeminiUnavailableError';
  }
}

interface GenTask {
  title: string;
  description?: string;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  duration?: number;
}

interface GenPlanItem {
  time: string;
  title: string;
  note?: string;
}

function cleanJson(text: string): string {
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const start = t.indexOf('[');
  const end = t.lastIndexOf(']');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  else {
    const so = t.indexOf('{');
    const eo = t.lastIndexOf('}');
    if (so >= 0 && eo > so) t = t.slice(so, eo + 1);
  }
  return t;
}

async function runGemini(system: string, user: string, tries = 2): Promise<string> {
  const key = getGeminiApiKey();
  if (!key) throw new GeminiUnavailableError();
  const ai = new GoogleGenAI({ apiKey: key });
  let lastErr: unknown = null;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: user,
        config: { systemInstruction: system, temperature: 0.7 },
      });
      const text = res.text;
      if (!text) throw new Error('استجابة فارغة من النموذج');
      return text;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  throw lastErr;
}

const SYSTEM_PROMPT = `أنت مساعد تنظيم حياة عربي محترف. تتحدث العربية الفصحى البسيطة.
تجيب دائمًا بـ JSON صالح فقط بدون أي نص إضافي أو أكواد markdown.
كن عمليًا وواقعيًا، واقترح مهام قابلة للتنفيذ ومتوازنة.`;

const VALID_CATEGORIES = ['work', 'study', 'personal', 'health', 'family', 'shopping', 'finance', 'social', 'home', 'other'];

function sanitizeGenTasks(arr: unknown[]): GenTask[] {
  const out: GenTask[] = [];
  for (const item of arr.slice(0, 12)) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const title = typeof o.title === 'string' ? o.title.trim() : '';
    if (!title || title.length > 150) continue;
    const cat = typeof o.category === 'string' && VALID_CATEGORIES.includes(o.category) ? o.category : 'other';
    const prio = o.priority === 'high' || o.priority === 'medium' || o.priority === 'low' ? o.priority : 'medium';
    const dur = typeof o.duration === 'number' ? Math.min(480, Math.max(5, Math.round(o.duration))) : undefined;
    const desc = typeof o.description === 'string' ? o.description.trim().slice(0, 300) : undefined;
    out.push({ title, description: desc, category: cat, priority: prio, duration: dur });
  }
  return out;
}

/** Generate smart task suggestions for a specific date. */
export async function suggestTasksForDate(
  dateKey: string,
  tasks: Task[],
  goals: Goal[],
): Promise<GenTask[]> {
  const { day, month, year } = parseDateKey(dateKey);
  const existing = tasks.map((t) => t.title).slice(0, 20);
  const goalTitles = goals.filter((g) => !g.completed).map((g) => g.title).slice(0, 10);
  const user = `التاريخ: ${year}-${month}-${day}
مهام موجودة مسبقًا في هذا اليوم: ${existing.length ? existing.join('، ') : 'لا يوجد'}
أهدافي الحالية: ${goalTitles.length ? goalTitles.join('، ') : 'لا يوجد'}

اقترح لي قائمة من 3 إلى 6 مهام ذكية ومناسبة لهذا اليوم (قد تشمل مهام متعلقة بأهدافي).
أعد JSON بهذا الشكل بالضبط:
[{"title":"عنوان المهمة","description":"شرح قصير","category":"work|study|personal|health|family|shopping|finance|social|home|other","priority":"low|medium|high","duration":30}]`;

  const raw = await runGemini(SYSTEM_PROMPT, user);
  try {
    const parsed = JSON.parse(cleanJson(raw));
    if (Array.isArray(parsed)) return sanitizeGenTasks(parsed);
  } catch {
    /* fall through */
  }
  // Last-resort parse: array of strings
  const titles = raw
    .split('\n')
    .map((l) => l.replace(/^[-*\d.)\s]+/, '').trim())
    .filter((l) => l.length > 3 && l.length < 150);
  return titles.slice(0, 6).map((title) => ({ title, category: 'other', priority: 'medium' as const }));
}

/** Generate a full-day schedule plan from the user's existing tasks. */
export async function generateDayPlan(
  dateKey: string,
  tasks: Task[],
  goals: Goal[],
): Promise<GenPlanItem[]> {
  const { day, month, year } = parseDateKey(dateKey);
  const dayTasks = tasks.map((t) => `${t.title}${t.duration ? ` (${t.duration} دقيقة)` : ''}${t.completed ? ' [منجزة]' : ''}`);
  const goalTitles = goals.filter((g) => !g.completed).map((g) => g.title).slice(0, 10);
  const user = `أنا أخطط ليوم ${day}/${month}/${year}. مهامي لهذا اليوم:
${dayTasks.length ? dayTasks.map((t, i) => `${i + 1}. ${t}`).join('\n') : 'لا توجد مهام بعد'}
أهدافي: ${goalTitles.length ? goalTitles.join('، ') : 'لا يوجد'}

نظّم لي جدولًا زمنيًا واقعيًا لليوم (من 6 صباحًا حتى 11 مساءً) مع توزيع فترات راحة.
أعد JSON بهذا الشكل:
[{"time":"08:00","title":"عنوان النشاط","note":"ملاحظة قصيرة"}]`;

  const raw = await runGemini(SYSTEM_PROMPT, user);
  try {
    const parsed = JSON.parse(cleanJson(raw));
    if (Array.isArray(parsed)) {
      return parsed
        .filter((x) => x && typeof x === 'object' && typeof (x as GenPlanItem).time === 'string' && typeof (x as GenPlanItem).title === 'string')
        .slice(0, 24)
        .map((x) => ({
          time: String((x as GenPlanItem).time).slice(0, 5),
          title: String((x as GenPlanItem).title).slice(0, 120),
          note: typeof (x as GenPlanItem).note === 'string' ? String((x as GenPlanItem).note).slice(0, 200) : undefined,
        }));
    }
  } catch {
    /* fall through */
  }
  return [];
}

/** Chat: answer questions about the user's tasks/goals or general organization advice. */
export async function chatWithAssistant(question: string, tasks: Task[], goals: Goal[]): Promise<string> {
  const summary = `لدي ${tasks.length} مهمة، منها ${tasks.filter((t) => t.completed).length} منجزة، و${goals.length} هدف (${goals.filter((g) => !g.completed).length} قيد العمل).
أهم مهامي غير المنجزة: ${tasks.filter((t) => !t.completed).slice(0, 15).map((t) => t.title).join('، ') || 'لا شيء'}
أهدافي: ${goals.map((g) => g.title).join('، ') || 'لا شيء'}`;
  const raw = await runGemini(
    'أنت مستشار تنظيم حياة ذكي. أجب بالعربية بإجابات عملية ومرتبة (استخدم عناوين وقوائم قصيرة عند الحاجة). لا تستخدم markdown مفرطًا.',
    `هذه بياناتي: ${summary}\n\nسؤالي: ${question.slice(0, 500)}`,
    3,
  );
  return raw.trim();
}

/** Monthly review: analyze the month's performance in Arabic text. */
export async function monthlyReview(tasks: Task[], month: number, year: number): Promise<string> {
  const monthTasks = tasks.filter((t) => t.month === month && t.year === year);
  const done = monthTasks.filter((t) => t.completed);
  const byCat: Record<string, number> = {};
  done.forEach((t) => {
    byCat[t.category] = (byCat[t.category] || 0) + 1;
  });
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const pct = monthTasks.length ? Math.round((done.length / monthTasks.length) * 100) : 0;
  const today = todayParts();
  const user = `أدائي في شهر ${month}/${year} حتى اليوم ${today.day}:
إجمالي المهام: ${monthTasks.length}
المنجزة: ${done.length} (${pct}%)
أكثر تصنيف إنجازًا: ${topCat ? getCategory(topCat[0]).label : '—'}
المهام المتبقية: ${monthTasks.filter((t) => !t.completed).slice(0, 10).map((t) => t.title).join('، ') || 'لا شيء'}

اكتب تقريرًا شهريًا قصيرًا (150-250 كلمة) بالعربية يشمل: ملخص الأداء، أبرز نقاط القوة، مجالات التحسين، وتوصيات للشهر القادم.`;
  return (await runGemini(SYSTEM_PROMPT, user, 3)).trim();
}


