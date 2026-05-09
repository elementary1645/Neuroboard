import { NextResponse } from "next/server";
import { addLecture } from "@/lib/store/lecture-store";
import { generateLectureArtifacts } from "@/lib/ai/lecture-pipeline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error: "GEMINI_API_KEY is missing.",
          details: "Set GEMINI_API_KEY in .env.local and restart the dev server."
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const title = String(formData.get("title") ?? "").trim();
    const file = formData.get("audio");

    if (!title) {
      return NextResponse.json(
        { error: "Lecture title is required." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Audio file is required." },
        { status: 400 }
      );
    }

    const hasMediaMime = file.type.startsWith("audio/") || file.type.startsWith("video/");
    const hasMediaExtension = /\.(mp3|wav|m4a|aac|flac|ogg|webm|mp4|mov|mkv)$/i.test(file.name);
    if (!hasMediaMime && !hasMediaExtension) {
      return NextResponse.json(
        { error: "Only audio/video lecture files are supported." },
        { status: 400 }
      );
    }

    if (file.size <= 0) {
      return NextResponse.json(
        { error: "Uploaded file is empty." },
        { status: 400 }
      );
    }

    const maxFileBytes = 100 * 1024 * 1024;
    if (file.size > maxFileBytes) {
      return NextResponse.json(
        {
          error: "File too large.",
          details: "Use a file under 100MB for reliable processing."
        },
        { status: 400 }
      );
    }

    const audioBuffer = Buffer.from(await file.arrayBuffer());
    const lecture = await generateLectureArtifacts({
      title,
      fileName: file.name,
      mimeType: (hasMediaMime ? file.type : "audio/mpeg") || "audio/mpeg",
      audioBuffer
    });

    addLecture(lecture);
    return NextResponse.json({ lecture });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to process lecture upload.",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
