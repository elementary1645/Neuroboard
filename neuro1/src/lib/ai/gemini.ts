import { GoogleGenerativeAI } from "@google/generative-ai";
import { GoogleAIFileManager } from "@google/generative-ai/server";
import { promises as fs } from "fs";
import os from "os";
import path from "path";

const MODEL = "gemini-2.5-flash";

interface GeminiLectureBundle {
  lectureSummary: string[];
  simplifiedNotes: string[];
  definitions: string[];
  importantQuestions: string[];
  simplifiedExplanations: string[];
}

function getGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: MODEL });
}

function getFileManager() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleAIFileManager(apiKey);
}

function safeJsonParse<T>(text: string): T | null {
  try {
    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

function splitLines(input: string, limit: number): string[] {
  return input
    .split(/\n+/)
    .map((s) => s.replace(/^[-*•]\s*/, "").trim())
    .filter((s) => s.length > 5)
    .slice(0, limit);
}

export async function summarizeLecture(transcript: string): Promise<string[]> {
  const model = getGeminiModel();
  if (!model) {
    return splitLines(transcript, 8).map((line, idx) => `Point ${idx + 1}: ${line}`);
  }

  const prompt = `
Create detailed medium-length notes from this lecture transcript.
Requirements:
- 6 to 8 sections
- each section has a heading and 2-3 bullet points
- include key examples and takeaways
- keep it readable and not overly long
- output plain text lines only

Transcript:
${transcript}
`;
  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return splitLines(text, 10);
  } catch {
    return splitLines(transcript, 8).map((line, idx) => `Point ${idx + 1}: ${line}`);
  }
}

export async function generateDefinitions(transcript: string): Promise<string[]> {
  const model = getGeminiModel();
  if (!model) {
    return splitLines(transcript, 5).map((line) => `Definition: ${line}`);
  }

  const prompt =
    "Extract 6 key definitions from this lecture transcript. Format each as: **Term** - definition in clear language.";
  try {
    const result = await model.generateContent(`${prompt}\n\nTranscript:\n${transcript}`);
    return splitLines(result.response.text(), 5);
  } catch {
    return splitLines(transcript, 5).map((line) => `Definition: ${line}`);
  }
}

export async function generateImportantQuestions(transcript: string): Promise<string[]> {
  const model = getGeminiModel();
  if (!model) {
    return splitLines(transcript, 4).map((line, idx) => `Important Q${idx + 1}: Explain "${line}"`);
  }

  const prompt =
    "Generate 6 high-quality important questions from this lecture transcript. Mix conceptual and example-based questions.";
  try {
    const result = await model.generateContent(`${prompt}\n\nTranscript:\n${transcript}`);
    return splitLines(result.response.text(), 4);
  } catch {
    return splitLines(transcript, 4).map((line, idx) => `Important Q${idx + 1}: Explain "${line}"`);
  }
}

export async function generateSimplifiedExplanations(transcript: string): Promise<string[]> {
  const model = getGeminiModel();
  if (!model) {
    return splitLines(transcript, 4).map((line) => `Simple: ${line}`);
  }

  const prompt =
    "Generate 6 key concepts from this transcript in beginner-friendly language. Keep each line concise but meaningful.";
  try {
    const result = await model.generateContent(`${prompt}\n\nTranscript:\n${transcript}`);
    return splitLines(result.response.text(), 4);
  } catch {
    return splitLines(transcript, 4).map((line) => `Simple: ${line}`);
  }
}

async function transcribeFromInlineAudio(params: {
  title: string;
  fileName: string;
  mimeType: string;
  audioBase64: string;
}): Promise<string | null> {
  const model = getGeminiModel();
  if (!model) {
    return null;
  }

  const prompt = `
You are a transcription engine for classroom lectures.
Return only the raw transcript text for this lecture audio.
Do not summarize.
Do not output JSON.
Lecture title: ${params.title}
Original file: ${params.fileName}
`;

  try {
    const result = await model.generateContent([
      { text: prompt },
      {
        inlineData: {
          mimeType: params.mimeType,
          data: params.audioBase64
        }
      }
    ]);
    const transcript = result.response.text().trim();
    return transcript || null;
  } catch (error) {
    console.error("transcribeFromInlineAudio failed:", error);
    throw error;
  }
}

async function transcribeViaFileApi(params: {
  title: string;
  fileName: string;
  mimeType: string;
  audioBuffer: Buffer;
}): Promise<string | null> {
  const model = getGeminiModel();
  const fileManager = getFileManager();
  if (!model || !fileManager) {
    return null;
  }

  const tempPath = path.join(os.tmpdir(), `${Date.now()}-${params.fileName}`);
  let uploadedName: string | null = null;
  try {
    await fs.writeFile(tempPath, params.audioBuffer);

    const uploadResult = await fileManager.uploadFile(tempPath, {
      mimeType: params.mimeType,
      displayName: params.title || params.fileName
    });
    uploadedName = uploadResult.file.name;

    let attempts = 0;
    let current = await fileManager.getFile(uploadedName);
    while (current.state === "PROCESSING" && attempts < 24) {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      current = await fileManager.getFile(uploadedName);
      attempts += 1;
    }

    if (current.state !== "ACTIVE" || !current.uri) {
      return null;
    }

    const result = await model.generateContent([
      {
        text: `Transcribe this lecture audio accurately. Return transcript text only, no JSON and no summary. Title: ${params.title}`
      },
      {
        fileData: {
          fileUri: current.uri,
          mimeType: params.mimeType
        }
      }
    ]);
    const transcript = result.response.text().trim();
    return transcript || null;
  } catch (error) {
    console.error("transcribeViaFileApi failed:", error);
    throw error;
  } finally {
    try {
      await fs.unlink(tempPath);
    } catch {
      // no-op
    }
    if (uploadedName) {
      try {
        await fileManager.deleteFile(uploadedName);
      } catch {
        // no-op
      }
    }
  }
}

export async function transcribeLectureAudio(params: {
  title: string;
  fileName: string;
  mimeType: string;
  audioBuffer: Buffer;
}): Promise<string | null> {
  const sizeBytes = params.audioBuffer.length;
  const smallFileLimit = 18 * 1024 * 1024;

  if (sizeBytes <= smallFileLimit) {
    const inline = await transcribeFromInlineAudio({
      title: params.title,
      fileName: params.fileName,
      mimeType: params.mimeType,
      audioBase64: params.audioBuffer.toString("base64")
    });
    if (inline) {
      return inline;
    }
  }

  return transcribeViaFileApi(params);
}

export async function generateLectureBundleFromTranscript(
  transcript: string
): Promise<GeminiLectureBundle | null> {
  const model = getGeminiModel();
  if (!model) {
    return null;
  }

  const prompt = `
From this lecture transcript, return valid JSON only with exact schema:
{
  "lectureSummary": ["string"],
  "simplifiedNotes": ["string"],
  "definitions": ["string"],
  "importantQuestions": ["string"],
  "simplifiedExplanations": ["string"]
}

Rules:
- lectureSummary: 6 to 8 medium-length structured notes (use headings, bullets, examples, takeaways)
- simplifiedNotes: 6 to 8 easy-to-understand notes for beginners
- definitions: 6 clear definitions
- importantQuestions: 6 exam-style questions
- simplifiedExplanations: 6 simple concept explanations

Transcript:
${transcript}
`;

  try {
    const result = await model.generateContent(prompt);
    const parsed = safeJsonParse<GeminiLectureBundle>(result.response.text());
    if (!parsed) {
      return null;
    }
    return {
      lectureSummary: parsed.lectureSummary?.slice(0, 8) ?? [],
      simplifiedNotes: parsed.simplifiedNotes?.slice(0, 8) ?? [],
      definitions: parsed.definitions?.slice(0, 6) ?? [],
      importantQuestions: parsed.importantQuestions?.slice(0, 6) ?? [],
      simplifiedExplanations: parsed.simplifiedExplanations?.slice(0, 6) ?? []
    };
  } catch {
    return null;
  }
}

export async function translateItemsWithGemini(params: {
  items: string[];
  targetLanguage: "English" | "Hindi" | "Kannada" | "Tamil" | "Telugu";
}): Promise<string[]> {
  if (params.targetLanguage === "English") {
    return params.items;
  }
  const model = getGeminiModel();
  if (!model || params.items.length === 0) {
    return params.items;
  }

  const prompt = `
Translate this JSON array of educational content into ${params.targetLanguage}.
Requirements:
- Preserve readability and structure (headings, bullet style markers, emphasis)
- Keep educational meaning accurate
- Return JSON only: { "items": ["..."] }

Input:
${JSON.stringify(params.items)}
`;

  try {
    const result = await model.generateContent(prompt);
    const parsed = safeJsonParse<{ items: string[] }>(result.response.text());
    if (!parsed?.items?.length) {
      return params.items;
    }
    return parsed.items;
  } catch {
    return params.items;
  }
}
