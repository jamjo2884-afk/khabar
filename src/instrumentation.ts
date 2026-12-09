export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const minutes = Number.parseInt(process.env.SYNC_INTERVAL_MINUTES ?? "30", 10);
  if (!Number.isFinite(minutes) || minutes <= 0) return;

  const { startSyncScheduler } = await import("./lib/scheduler");
  startSyncScheduler(minutes);
}
