import { topicColor } from "@/lib/topics";

export default function TopicBadge({ topic }: { topic: string }) {
  return <span className={`badge ${topicColor(topic)}`}>{topic}</span>;
}
