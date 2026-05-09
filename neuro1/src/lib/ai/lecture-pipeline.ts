import { LectureArtifact } from "@/types/lecture";
import {
  generateDefinitions,
  generateLectureBundleFromTranscript,
  generateImportantQuestions,
  generateSimplifiedExplanations,
  summarizeLecture,
  transcribeLectureAudio
} from "@/lib/ai/gemini";

interface GenerateLectureArtifactsInput {
  title: string;
  fileName: string;
  mimeType: string;
  audioBuffer: Buffer;
}

export async function generateLectureArtifactsFromTranscript(params: {
  title: string;
  fileName: string;
  transcript: string;
  source: "upload" | "live";
}): Promise<LectureArtifact> {
  const transcript = params.transcript.trim();
  const bundle = await generateLectureBundleFromTranscript(transcript);

  const [notes, questions, keyConcepts, definitions] = await Promise.all([
    bundle?.lectureSummary?.length
      ? Promise.resolve(bundle.lectureSummary.slice(0, 8))
      : summarizeLecture(transcript),
    bundle?.importantQuestions?.length
      ? Promise.resolve(bundle.importantQuestions)
      : generateImportantQuestions(transcript),
    bundle?.simplifiedExplanations?.length
      ? Promise.resolve(bundle.simplifiedExplanations)
      : generateSimplifiedExplanations(transcript),
    bundle?.definitions?.length
      ? Promise.resolve(bundle.definitions)
      : generateDefinitions(transcript)
  ]);

  const simplifiedNotes =
    bundle?.simplifiedNotes?.length
      ? bundle.simplifiedNotes.slice(0, 8)
      : notes.map((line) => line.replace(/^#{1,3}\s*/g, "").slice(0, 180));

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    title: params.title,
    fileName: params.fileName,
    transcript,
    notes,
    simplifiedNotes,
    definitions,
    keyConcepts,
    questions,
    source: params.source
  };
}

export async function generateLectureArtifacts(
  input: GenerateLectureArtifactsInput
): Promise<LectureArtifact> {
  let transcriptFromGemini: string | null = null;
  try {
    transcriptFromGemini = await transcribeLectureAudio({
      title: input.title,
      fileName: input.fileName,
      mimeType: input.mimeType,
      audioBuffer: input.audioBuffer
    });
  } catch (error) {
    throw new Error(`Gemini API Error: ${error instanceof Error ? error.message : String(error)}`);
  }

  const transcript = transcriptFromGemini?.trim();
  if (!transcript) {
    throw new Error(
      "Transcription failed. Check GEMINI_API_KEY and retry with a shorter/clearer audio file."
    );
  }

  return generateLectureArtifactsFromTranscript({
    title: input.title,
    fileName: input.fileName,
    transcript,
    source: "upload"
  });
}
