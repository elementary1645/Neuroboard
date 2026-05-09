import { NextResponse } from "next/server";
import { getLatestLecture, getLiveSession } from "@/lib/store/lecture-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const lecture = getLatestLecture();
  const liveSession = getLiveSession();
  return NextResponse.json({ lecture, liveSession });
}
