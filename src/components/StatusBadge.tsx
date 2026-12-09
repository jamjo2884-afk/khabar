import { STATUS_LABELS, type ArticleStatus } from "@/lib/types";

const STYLES: Record<ArticleStatus, string> = {
  NEW: "bg-slate-100 text-slate-600",
  REWRITTEN: "bg-amber-50 text-amber-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-rose-50 text-rose-700",
};

export default function StatusBadge({ status }: { status: ArticleStatus }) {
  return <span className={`badge ${STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}
