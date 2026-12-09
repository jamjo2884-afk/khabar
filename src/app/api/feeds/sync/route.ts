import { NextResponse } from "next/server";
import { syncAllFeeds } from "@/lib/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(await syncAllFeeds());
}
