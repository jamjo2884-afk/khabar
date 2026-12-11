import { TOPICS, type TopicLabel } from "./classify";

export const NO_TOPIC = "بدون دسته" as const;

// هر دسته رنگ ثابت خودش را دارد؛ هیچ دو دسته‌ای یک رنگ نمی‌گیرند.
const TOPIC_CLASSES: Record<string, string> = {
  "ایران": "bg-rose-50 text-rose-700",
  "جهان": "bg-blue-50 text-blue-700",
  "سیاست": "bg-violet-50 text-violet-700",
  "اقتصاد": "bg-emerald-50 text-emerald-700",
  "فناوری": "bg-cyan-50 text-cyan-700",
  "ورزش": "bg-orange-50 text-orange-700",
  "سلامت": "bg-teal-50 text-teal-700",
  "فرهنگ و هنر": "bg-fuchsia-50 text-fuchsia-700",
  "جامعه": "bg-amber-50 text-amber-700",
  "محیط زیست": "bg-lime-50 text-lime-800",
  "بدون دسته": "bg-slate-100 text-slate-600",
};

export function topicColor(topic: string): string {
  return TOPIC_CLASSES[topic] ?? TOPIC_CLASSES[NO_TOPIC] ?? "bg-slate-100 text-slate-600";
}

export function isKnownTopic(value: string): value is TopicLabel {
  return (TOPICS as readonly string[]).includes(value);
}

export function topicFilterValue(searchTopic: string | null): string | null {
  if (searchTopic === null) return null;
  if (searchTopic === NO_TOPIC) return NO_TOPIC;
  return isKnownTopic(searchTopic) ? searchTopic : null;
}
