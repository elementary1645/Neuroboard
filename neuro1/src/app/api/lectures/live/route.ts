import { NextResponse } from "next/server";
import { generateLectureArtifactsFromTranscript } from "@/lib/ai/lecture-pipeline";
import {
  appendLiveTranscript,
  getLiveSession,
  startLiveSession,
  stopLiveSession,
  updateLatestLecture
} from "@/lib/store/lecture-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action: "start" | "chunk" | "stop" | "process";
      title?: string;
      chunk?: string;
    };

    if (body.action === "start") {
      const liveSession = startLiveSession(body.title || "Live Lecture");
      return NextResponse.json({ ok: true, liveSession });
    }

    if (body.action === "stop") {
      const liveSession = stopLiveSession();
      return NextResponse.json({ ok: true, liveSession });
    }

    if (body.action === "chunk") {
      const chunk = (body.chunk || "").trim();
      if (!chunk) {
        return NextResponse.json({ ok: false, error: "Chunk is empty." }, { status: 400 });
      }
      const liveSession = appendLiveTranscript(chunk);
      const transcript = liveSession.transcript.trim();

      const lastProcessedLength = liveSession.lastProcessedLength || 0;
      if (transcript.length - lastProcessedLength >= 500) {
        liveSession.lastProcessedLength = transcript.length;
        
        generateLectureArtifactsFromTranscript({
          title: liveSession.title || body.title || "Live Lecture",
          fileName: "live-session.txt",
          transcript,
          source: "live"
        }).then(lecture => {
          updateLatestLecture(lecture);
        }).catch(console.error);
      }

      return NextResponse.json({ ok: true, liveSession });
    }

    if (body.action === "process") {
      const liveSession = getLiveSession();
      const transcript = liveSession.transcript.trim();
      if (!transcript) {
        return NextResponse.json(
          { ok: false, error: "No live transcript available to process." },
          { status: 400 }
        );
      }

      const lecture = await generateLectureArtifactsFromTranscript({
        title: liveSession.title || body.title || "Live Lecture",
        fileName: "live-session.txt",
        transcript,
        source: "live"
      });
      updateLatestLecture(lecture);
      return NextResponse.json({ ok: true, lecture, liveSession });
    }

    return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Live processing failed.",
        details: error instanceof Error ? error.message : "Unknown error",
        liveSession: getLiveSession()
      },
      { status: 500 }
    );
  }
}
