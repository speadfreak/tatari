import { NextResponse, type NextRequest } from "next/server";
import { sweepQuickJobs } from "@/actions/quick-jobs";
import { processPending } from "@/lib/notify-queue";

export const dynamic = "force-dynamic";

/**
 * Cron sweep — expires stale claim windows, auto-extends once, auto-confirms
 * opted-in jobs, drains the notification queue. Vercel Cron hits this every
 * 5 minutes (see vercel.json); protected by CRON_SECRET when set.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const provided = req.headers.get("authorization") ?? "";
    if (provided !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }
  const sweep = await sweepQuickJobs();
  const dispatched = await processPending(50);
  return NextResponse.json({ ok: true, ...sweep, dispatched });
}
