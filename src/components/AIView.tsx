import { useEffect, useRef, useState } from 'react';
import { Bot, FileText, Loader2, Send, Sparkles, UserRound } from 'lucide-react';
import type { Goal, Task } from '../lib/types';
import { ARABIC_MONTHS, todayParts } from '../lib/constants';
import { chatWithAssistant, GeminiUnavailableError, monthlyReview } from '../lib/gemini';
import { toast } from './ui';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  { label: 'لخّص مهام اليوم', prompt: 'لخّص لي مهام اليوم المتبقية ورتبها حسب الأولوية.' },
  { label: 'نظّم أسبوعي', prompt: 'ساعدني أنظم أسبوعي القادم بشكل أفضل مع نصائح عملية.' },
  { label: 'أين أتقدم؟', prompt: 'حلّل تقدمي العام في المهام وأهدافي وأخبرني أين أحتاج للتركيز أكثر.' },
  { label: 'اقترح عادات يومية', prompt: 'اقترح لي 3 عادات يومية صغيرة تساعدني على زيادة إنتاجيتي.' },
];

export default function AIView({
  tasks,
  goals,
}: {
  tasks: Task[];
  goals: Goal[];
}): React.JSX.Element {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      text: 'أهلاً! أنا مساعدك الذكي 🤖\nأستطيع مساعدتك في تنظيم مهامك، تحليل تقدمك، واقتراح خطط أفضل. اسألني عن أي شيء أو اختر من الأسئلة الجاهزة.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const t = todayParts();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, review, busy]);

  async function send(text: string): Promise<void> {
    const q = text.trim();
    if (!q || busy) return;
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    setBusy(true);
    try {
      const answer = await chatWithAssistant(q, tasks, goals);
      setMessages((m) => [...m, { role: 'assistant', text: answer }]);
    } catch (e) {
      const msg = e instanceof GeminiUnavailableError ? e.message : 'عذرًا، حدث خطأ أثناء المحادثة. حاول مجددًا.';
      setMessages((m) => [...m, { role: 'assistant', text: msg }]);
      if (!(e instanceof GeminiUnavailableError)) toast('error', 'فشل الاتصال بالمساعد');
    } finally {
      setBusy(false);
    }
  }

  async function generateReview(): Promise<void> {
    setReviewBusy(true);
    try {
      const text = await monthlyReview(tasks, t.month, t.year);
      setReview(text);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'تعذر توليد التقرير.');
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <div className="anim-fade-up space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black text-slate-800 dark:text-slate-100">
          <Bot className="h-6 w-6 text-primary-500" /> المساعد الذكي
        </h1>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          محادثة ذكية مدعومة بـ Gemini — يفهم بياناتك ويقترح خططًا واقعية
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Chat */}
        <div className="card flex h-[560px] flex-col lg:col-span-2">
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    m.role === 'assistant' ? 'bg-primary-100 text-primary-600 dark:bg-primary-500/20 dark:text-primary-300' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                  }`}
                >
                  {m.role === 'assistant' ? <Bot className="h-4 w-4" /> : <UserRound className="h-4 w-4" />}
                </div>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-7 ${
                    m.role === 'assistant'
                      ? 'rounded-tr-sm bg-surface-100 text-slate-700 dark:bg-white/8 dark:text-slate-200'
                      : 'rounded-tl-sm bg-primary-600 text-white'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-primary-500" /> المساعد يكتب...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-surface-200 p-3 dark:border-white/10">
            <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => send(p.prompt)}
                  className="chip shrink-0 bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-500/15 dark:text-primary-200 dark:hover:bg-primary-500/25"
                >
                  <Sparkles className="h-3 w-3" /> {p.label}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <input
                className="input"
                placeholder="اكتب سؤالك عن مهامك وأهدافك..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" className="btn-primary shrink-0 !px-3.5" disabled={busy || !input.trim()} aria-label="إرسال">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Side: monthly review */}
        <div className="space-y-4">
          <div className="card p-4">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-700 dark:text-slate-200">
              <FileText className="h-4 w-4 text-primary-500" /> تقرير شهر {ARABIC_MONTHS[t.month - 1]}
            </h2>
            <p className="mt-1 text-xs leading-6 text-slate-500 dark:text-slate-400">
              تحليل ذكي لأدائك هذا الشهر: الإنجاز، نقاط القوة، ومجالات التحسين.
            </p>
            <button className="btn-primary mt-3 w-full" onClick={generateReview} disabled={reviewBusy}>
              {reviewBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> جاري التحليل...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> توليد التقرير
                </>
              )}
            </button>
            {review && (
              <div className="anim-fade-up mt-3 max-h-72 space-y-2 overflow-y-auto rounded-xl border border-surface-200 p-3 text-xs leading-6 text-slate-600 dark:border-white/10 dark:text-slate-300">
                {review.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            )}
          </div>

          <div className="card p-4 text-xs leading-6 text-slate-500 dark:text-slate-400">
            <h2 className="mb-1.5 text-sm font-extrabold text-slate-700 dark:text-slate-200">السياق المعطى للمساعد</h2>
            <p>• {tasks.length} مهمة ({tasks.filter((x) => x.completed).length} منجزة)</p>
            <p>• {goals.length} هدف ({goals.filter((x) => x.completed).length} مكتمل)</p>
            <p>• يحدّث نفسه تلقائيًا مع كل إضافة</p>
            <p className="mt-2 text-[10px] text-slate-400">يتطلب مفتاح Gemini API — أضفه من الإعدادات إن لم يظهر مفتاح افتراضي.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
