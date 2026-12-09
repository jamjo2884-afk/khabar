import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatJalaliDateTime } from "@/lib/date";
import { ARTICLE_STATUSES, STATUS_LABELS, isArticleStatus, type ArticleStatus } from "@/lib/types";
import StatusBadge from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

const DOT: Record<ArticleStatus, string> = {
  NEW: "bg-slate-400",
  REWRITTEN: "bg-amber-500",
  APPROVED: "bg-emerald-500",
  REJECTED: "bg-rose-500",
};

export default async function DashboardPage() {
  const [grouped, feedCount, latest, articleCount] = await Promise.all([
    prisma.article.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.feed.count(),
    prisma.article.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, title: true, status: true, createdAt: true },
    }),
    prisma.article.count(),
  ]);

  const counts: Record<ArticleStatus, number> = { NEW: 0, REWRITTEN: 0, APPROVED: 0, REJECTED: 0 };
  for (const row of grouped) {
    if (isArticleStatus(row.status)) {
      counts[row.status] = row._count._all;
    }
  }

  return (
    <div className="space-y-6">
      <section className="hero overflow-hidden rounded-2xl px-6 py-7 text-white shadow-sm sm:px-8">
        <p className="text-xs font-medium text-blue-100">پیشخوان</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">نیوزبات ۲</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-blue-50">
          خوراک‌های خبری را بخوانید، متن را با هوش مصنوعی بازنویسی کنید و خروجی را تأیید یا رد کنید.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/articles" className="btn btn-hero">
            مقاله‌ها و بازنویسی
          </Link>
          <Link href="/feeds" className="btn btn-hero">
            مدیریت خوراک‌ها
          </Link>
          <Link href="/review" className="btn btn-hero">
            صف بررسی
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ARTICLE_STATUSES.map((status) => (
          <Link key={status} href={`/articles?status=${status}`} className="card card-pad transition hover:border-blue-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{STATUS_LABELS[status]}</span>
              <span className={`h-2 w-2 rounded-full ${DOT[status]}`} />
            </div>
            <div className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{counts[status]}</div>
            <div className="mt-0.5 text-[11px] text-slate-400">مقاله</div>
          </Link>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card card-pad lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">آخرین مقاله‌ها</h2>
            <Link href="/articles" className="text-xs font-medium text-blue-700 hover:underline">
              دیدن همه
            </Link>
          </div>

          {latest.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              هنوز مقاله‌ای ثبت نشده است. ابتدا یک خوراک اضافه کنید و همگام‌سازی را بزنید.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {latest.map((article) => (
                <li key={article.id}>
                  <Link
                    href="/articles"
                    className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-800">{article.title}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{formatJalaliDateTime(article.createdAt)}</div>
                    </div>
                    {isArticleStatus(article.status) ? <StatusBadge status={article.status} /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card card-pad flex flex-col gap-4">
          <h2 className="text-sm font-bold text-slate-900">خلاصه</h2>

          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs text-slate-500">همه مقاله‌ها</span>
            <span className="text-lg font-bold tabular-nums">{articleCount}</span>
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs text-slate-500">خوراک‌های ثبت‌شده</span>
            <span className="text-lg font-bold tabular-nums">{feedCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">در انتظار بررسی</span>
            <span className="text-lg font-bold tabular-nums text-amber-600">{counts.REWRITTEN}</span>
          </div>

          <Link href="/review" className="btn btn-secondary mt-auto">
            رفتن به صف بررسی
          </Link>
        </section>
      </div>
    </div>
  );
}
