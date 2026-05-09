import { NextResponse } from "next/server";
import { translateItemsWithGemini } from "@/lib/ai/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      items: string[];
      language: "English" | "Hindi" | "Kannada" | "Tamil" | "Telugu";
    };

    const items = Array.isArray(body.items) ? body.items : [];
    const language = body.language || "English";
    const translated = await translateItemsWithGemini({
      items,
      targetLanguage: language
    });

    return NextResponse.json({ items: translated });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Translation failed.",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
