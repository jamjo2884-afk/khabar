import { syncAllFeeds } from "./sync";

const state = globalThis as typeof globalThis & {
  __newsbotSyncTimer?: ReturnType<typeof setInterval>;
};

async function runSyncOnce(): Promise<void> {
  try {
    const summary = await syncAllFeeds();
    console.log(`[newsbot] scheduled sync: ${summary.created} new article(s)`);
  } catch (error) {
    console.error("[newsbot] scheduled sync failed:", error instanceof Error ? error.message : error);
  }
}

/** یک تایمر همگام‌سازی می‌سازد. اجرای دوباره تایمر تازه نمی‌سازد. */
export function startSyncScheduler(minutes: number): void {
  if (state.__newsbotSyncTimer) return;

  state.__newsbotSyncTimer = setInterval(() => void runSyncOnce(), minutes * 60_000);
  console.log(`[newsbot] sync scheduled every ${minutes} minute(s)`);
}
