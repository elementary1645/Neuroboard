"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LectureArtifact, LiveSession } from "@/types/lecture";

export function ProfileSummary() {
  const [lectures, setLectures] = useState<LectureArtifact[]>([]);
  const [recentLocal, setRecentLocal] = useState<string[]>([]);
  const [liveSession, setLiveSession] = useState<LiveSession | null>(null);

  useEffect(() => {
    const run = async () => {
      const response = await fetch("/api/lectures", { cache: "no-store" });
      const data = (await response.json()) as {
        lectures: LectureArtifact[];
        liveSession?: LiveSession;
      };
      setLectures(data.lectures ?? []);
      setLiveSession(data.liveSession ?? null);
    };
    void run();

    const recent = JSON.parse(localStorage.getItem("neuroboard_recent_lectures") || "[]") as string[];
    setRecentLocal(recent);
  }, []);

  const teacherRecent = lectures.slice(0, 5).map((item) => item.title);
  const savedNotes = lectures.reduce((sum, lecture) => sum + lecture.notes.length, 0);
  const aiItemsProcessed = lectures.reduce(
    (sum, lecture) =>
      sum +
      lecture.notes.length +
      lecture.definitions.length +
      lecture.keyConcepts.length +
      lecture.questions.length,
    0
  );
  const weakConcepts = lectures
    .flatMap((lecture) => lecture.keyConcepts)
    .slice(0, 4);
  const streak = Math.min(lectures.length * 2 + 1, 21);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="soft-glow transition-all duration-200 hover:-translate-y-0.5">
        <CardHeader>
          <CardTitle>Teacher Profile</CardTitle>
          <CardDescription>AI teaching cockpit snapshot.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Profile</p>
            <p className="mt-1 text-base font-semibold">Dr. Neuro Instructor</p>
            <p className="text-muted-foreground">Subject specialization: Cognitive Science</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              Lectures processed: <span className="font-semibold">{lectures.length}</span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              AI processing stats: <span className="font-semibold">{aiItemsProcessed}</span>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            Active live session:{" "}
            <span className={liveSession?.active ? "font-semibold text-primary" : "font-semibold text-muted-foreground"}>
              {liveSession?.active ? "Running" : "Not active"}
            </span>
          </div>
          <div className="space-y-2">
            <p className="text-muted-foreground">Recent uploads</p>
            {teacherRecent.length ? (
              teacherRecent.map((title) => (
                <div key={title} className="rounded-lg border border-white/10 bg-white/5 p-2">
                  {title}
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-white/20 bg-white/5 p-3 text-muted-foreground">
                No uploads yet.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="soft-glow transition-all duration-200 hover:-translate-y-0.5">
        <CardHeader>
          <CardTitle>Student Profile</CardTitle>
          <CardDescription>Learning progress and activity snapshot.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              Saved notes: <span className="font-semibold">{savedNotes}</span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              Learning streak: <span className="font-semibold">{streak} days</span>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="mb-2 text-muted-foreground">Weak concepts</p>
            {weakConcepts.length ? weakConcepts.map((concept) => (
              <div key={concept} className="mb-1 rounded-lg bg-black/20 px-2 py-1 text-xs">
                {concept}
              </div>
            )) : <p className="text-muted-foreground">Not enough data yet.</p>}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="mb-2 text-muted-foreground">Activity timeline</p>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>Today - Reviewed generated notes</p>
              <p>Yesterday - Practiced key concepts</p>
              <p>Last week - Completed lecture recap</p>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-muted-foreground">Recent lectures</p>
            {recentLocal.length ? (
              recentLocal.slice(0, 5).map((title) => (
                <div key={title} className="rounded-lg border border-white/10 bg-white/5 p-2">
                  {title}
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-white/20 bg-white/5 p-3 text-muted-foreground">
                No recent lectures yet.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
