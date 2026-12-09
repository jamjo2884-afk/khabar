import { prisma } from "@/lib/prisma";
import { formatJalaliDateTime } from "@/lib/date";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";

export const dynamic = "force-dynamic";

const LEVEL_STYLES: Record<string, string> = {
  INFO: "bg-slate-100 text-slate-600",
  WARN: "bg-amber-50 text-amber-700",
  ERROR: "bg-rose-50 text-rose-700",
};

export default async function LogsPage() {
  const logs = await prisma.log.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <div className="space-y-5">
      <PageHeader title="لاگ‌ها" description="۲۰۰ رویداد آخر برنامه." />

      {logs.length === 0 ? (
        <EmptyState icon="info" title="هنوز لاگی ثبت نشده است" description="با همگام‌سازی یا بازنویسی، رویدادها اینجا ثبت می‌شوند." />
      ) : (
        <section className="card overflow-hidden">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] text-slate-500">
                <th className="px-4 py-2.5 font-medium">زمان</th>
                <th className="px-4 py-2.5 font-medium">سطح</th>
                <th className="px-4 py-2.5 font-medium">پیام</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-slate-100 align-top transition hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                    {formatJalaliDateTime(log.createdAt)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`badge ${LEVEL_STYLES[log.level] ?? "bg-slate-100 text-slate-600"}`}>{log.level}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs leading-6 text-slate-700" dir="auto">
                    {log.message}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
