import { NextResponse } from "next/server";
import { getLectures, getLiveSession } from "@/lib/store/lecture-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ lectures: getLectures(), liveSession: getLiveSession() });
}
