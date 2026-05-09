"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LectureArtifact } from "@/types/lecture";

type ProcessingStage =
  | "idle"
  | "uploading"
  | "transcribing"
  | "generating"
  | "structuring"
  | "done";

export function UploadLectureForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LectureArtifact | null>(null);
  const [typedNotes, setTypedNotes] = useState<string[]>([]);

  function stageClass(step: ProcessingStage) {
    const active =
      stage === step ||
      (stage === "transcribing" && step === "uploading") ||
      (stage === "generating" && (step === "uploading" || step === "transcribing")) ||
      (stage === "structuring" &&
        (step === "uploading" || step === "transcribing" || step === "generating")) ||
      (stage === "done" && step !== "idle");
    return active
      ? "border-primary/40 bg-primary/10 text-primary"
      : "border-white/10 bg-white/5 text-muted-foreground";
  }

  async function onSubmit(formData: FormData) {
    setLoading(true);
    setStage("uploading");
    setError(null);
    try {
      const t1 = setTimeout(() => setStage("transcribing"), 900);
      const t2 = setTimeout(() => setStage("generating"), 2100);
      const t3 = setTimeout(() => setStage("structuring"), 3200);
      const response = await fetch("/api/lectures/upload", {
        method: "POST",
        body: formData
      });
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      const data = (await response.json()) as {
        error?: string;
        details?: string;
        lecture?: LectureArtifact;
      };
      if (!response.ok || !data.lecture) {
        throw new Error(
          [data.error, data.details].filter(Boolean).join(" ") || "Failed to upload lecture."
        );
      }
      setResult(data.lecture);
      setStage("done");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unexpected error.");
      setStage("idle");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!result?.notes?.length) {
      setTypedNotes([]);
      return;
    }

    setTypedNotes([]);
    let noteIdx = 0;
    let charIdx = 0;

    const interval = setInterval(() => {
      const current = result.notes[noteIdx];
      if (!current) {
        clearInterval(interval);
        return;
      }
      const slice = current.slice(0, charIdx + 1);
      setTypedNotes((prev) => {
        const next = [...prev];
        next[noteIdx] = slice;
        return next;
      });
      charIdx += 1;
      if (charIdx >= current.length) {
        noteIdx += 1;
        charIdx = 0;
      }
      if (noteIdx >= result.notes.length) {
        clearInterval(interval);
      }
    }, 12);

    return () => clearInterval(interval);
  }, [result]);

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <Card className="shadow-glow soft-glow">
        <CardHeader>
          <CardTitle>Teacher Screen</CardTitle>
          <CardDescription>
            Upload one lecture and process AI notes for students.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={onSubmit} className="space-y-4">
            <Input name="title" placeholder="Lecture title" required />
            <Input name="audio" type="file" accept="audio/*,video/*" required />
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Processing Lecture...
                </>
              ) : (
                <>
                  <UploadCloud className="mr-2 size-4" />
                  Process Lecture
                </>
              )}
            </Button>
          </form>
          {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Processing Status</CardTitle>
          <CardDescription>Smooth multi-step AI pipeline status.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <div className={`rounded-xl border p-3 text-sm transition ${stageClass("uploading")}`}>
            Uploading
          </div>
          <div className={`rounded-xl border p-3 text-sm transition ${stageClass("transcribing")}`}>
            Transcribing
          </div>
          <div className={`rounded-xl border p-3 text-sm transition ${stageClass("generating")}`}>
            Generating Notes
          </div>
          <div className={`rounded-xl border p-3 text-sm transition ${stageClass("structuring")}`}>
            Structuring Concepts
          </div>
        </CardContent>
      </Card>

      {result ? (
        <Card className="soft-glow">
          <CardHeader>
            <CardTitle>Processing Complete</CardTitle>
            <CardDescription>
              <a href="/student" className="text-primary underline underline-offset-4">
                Open Student Screen
              </a>{" "}
              to view generated content.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-muted-foreground">
              {result.title} processed successfully.
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                <Sparkles className="size-4 text-primary" />
                Generated Notes Preview
              </p>
              <div className="space-y-2 text-sm text-foreground/90">
                {(typedNotes.length ? typedNotes : result.notes.slice(0, 4)).slice(0, 4).map((note, idx) => (
                  <p key={`${idx}-${note}`}>{note}</p>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
