const JALALI_DATE_TIME = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  calendar: "persian",
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatJalaliDateTime(value: Date | string | null | undefined): string {
  const date = toDate(value);
  return date ? JALALI_DATE_TIME.format(date) : "—";
}

/** ابتدای امروز به وقت تهران، برای شمارش سقف روزانه. */
export function startOfTodayTehran(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  // en-CA خروجی YYYY-MM-DD می‌دهد.
  return new Date(`${parts}T00:00:00+03:30`);
}
