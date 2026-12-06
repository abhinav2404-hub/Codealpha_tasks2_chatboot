import { BarChart3, MessageCircle } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export interface InsightMessage {
  role: 'user' | 'assistant';
  topic?: string | null;
  createdAt?: string;
}

interface ChatInsightsProps {
  messages: InsightMessage[];
  title?: string;
  caption?: string;
  note?: string;
}

const TOPICS: Record<string, string> = {
  project_tasks: 'Projects',
  github_submission: 'GitHub',
  linkedin_requirements: 'LinkedIn',
  certificate_support: 'Support',
  other: 'Other',
};

const DAY_MS = 24 * 60 * 60 * 1000;

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function ChatInsights({
  messages,
  title = 'Your activity',
  caption = 'Recent chat',
  note = 'Based on your saved conversation',
}: ChatInsightsProps) {
  const reduceMotion = useReducedMotion();
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
    return {
      key: dayKey(date),
      label: date.toLocaleDateString(undefined, { weekday: 'narrow' }),
      count: 0,
    };
  });
  const daysByKey = new Map<string, (typeof days)[number]>();
  for (const day of days) daysByKey.set(day.key, day);
  const topics = new Map<string, number>();
  let totalRecentMessages = 0;

  for (const message of messages) {
    if (message.role === 'assistant' && message.topic && message.topic !== 'greeting') {
      const label = TOPICS[message.topic] ? message.topic : 'other';
      topics.set(label, (topics.get(label) ?? 0) + 1);
    }

    if (message.createdAt) {
      const date = new Date(message.createdAt);
      if (!Number.isNaN(date.getTime()) && date.getTime() >= now.getTime() - 7 * DAY_MS) {
        const day = daysByKey.get(dayKey(date));
        if (day) {
          day.count += 1;
          totalRecentMessages += 1;
        }
      }
    }
  }

  const maxDayCount = Math.max(1, ...days.map((day) => day.count));
  const chartPoints = days.map((day, index) => ({
    x: 4 + (index * 160) / 6,
    y: 36 - (day.count / maxDayCount) * 26,
  }));
  const trendPath = chartPoints
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
  const areaPath = `${trendPath} L 164 40 L 4 40 Z`;
  const topicRows = [...topics.entries()]
    .map(([topic, count]) => ({ label: TOPICS[topic], count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
  const maxTopicCount = Math.max(1, ...topicRows.map((topic) => topic.count));

  return (
    <section
      aria-label="Chat activity insights"
      className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <BarChart3 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
          {title}
        </div>
        <span className="text-[10px] text-slate-400">{caption}</span>
      </div>

      <div className="mt-3 grid grid-cols-[1fr_auto] gap-3">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[10px] text-slate-500">
            <span>Messages · 7 days</span>
            <span className="tabular-nums">{totalRecentMessages}</span>
          </div>
          <div
            role="img"
            aria-label={`Messages over the last seven days: ${days.map((day) => `${day.label} ${day.count}`).join(', ')}`}
            className="relative h-14 overflow-hidden rounded-lg bg-slate-50 px-2 pt-1"
          >
            <svg className="h-10 w-full overflow-visible" viewBox="0 0 168 42" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#818cf8" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#818cf8" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path d="M 0 10 H 168 M 0 24 H 168 M 0 40 H 168" stroke="#e2e8f0" strokeWidth="0.7" />
              <motion.path
                d={areaPath}
                fill="url(#activity-fill)"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reduceMotion ? 0 : 0.5 }}
              />
              <motion.path
                d={trendPath}
                fill="none"
                stroke="#6366f1"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: reduceMotion ? 0 : 0.8, ease: 'easeOut' }}
              />
              {chartPoints.map((point, index) => (
                <motion.circle
                  key={days[index].key}
                  cx={point.x}
                  cy={point.y}
                  r="2.2"
                  fill="#4f46e5"
                  stroke="white"
                  strokeWidth="1.2"
                  initial={reduceMotion ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : 0.3 + index * 0.06 }}
                />
              ))}
            </svg>
            <div className="absolute inset-x-2 bottom-0 flex justify-between">
              {days.map((day) => (
                <span key={day.key} className="text-[9px] text-slate-400" aria-hidden="true">{day.label}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="w-[90px] border-l border-slate-100 pl-3">
          <div className="mb-2 flex items-center gap-1 text-[10px] text-slate-500">
            <MessageCircle className="h-3 w-3" aria-hidden="true" /> Topics
          </div>
          {topicRows.length ? (
            <div className="space-y-1.5">
              {topicRows.map((topic, index) => (
                <div key={topic.label}>
                  <div className="mb-0.5 flex justify-between text-[9px] text-slate-500">
                    <span>{topic.label}</span><span className="tabular-nums">{topic.count}</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${topic.label}: ${topic.count} answers`}>
                    <motion.div
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: topic.count / maxTopicCount }}
                      transition={{ duration: reduceMotion ? 0 : 0.38, delay: reduceMotion ? 0 : index * 0.05 }}
                      style={{ originX: 0 }}
                      className="h-full rounded-full bg-violet-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10px] leading-relaxed text-slate-400">Topics appear after your first answer.</p>
          )}
        </div>
      </div>
      <p className="mt-2 text-[9px] text-slate-400">{note}</p>
    </section>
  );
}
