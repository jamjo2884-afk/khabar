export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="card h-24 animate-pulse bg-slate-100" />
        ))}
      </div>
      <div className="card h-64 animate-pulse bg-slate-100" />
    </div>
  );
}
