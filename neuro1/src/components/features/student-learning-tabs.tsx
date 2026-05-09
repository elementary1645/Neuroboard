"use client";

import { ReactNode, useEffect, useState } from "react";
import { BookOpenText, CircleHelp, Copy, Download, Lightbulb, NotebookText, Sparkles } from "lucide-react";
import { LectureArtifact, LiveSession } from "@/types/lecture";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type TabKey = "notes" | "definitions" | "concepts" | "questions";

const tabs: { key: TabKey; label: string; icon: ReactNode }[] = [
  { key: "notes", label: "Notes", icon: <NotebookText className="size-4" /> },
  { key: "definitions", label: "Definitions", icon: <BookOpenText className="size-4" /> },
  { key: "concepts", label: "Key Concepts", icon: <Lightbulb className="size-4" /> },
  { key: "questions", label: "Questions", icon: <CircleHelp className="size-4" /> }
];

function ListCards({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-dashed border-white/20 bg-white/5 p-8 text-center text-sm text-muted-foreground">
        {empty}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {items.map((item, idx) => (
        <div key={`${idx}-${item.slice(0, 32)}`} className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed">
          {item}
        </div>
      ))}
    </div>
  );
}

export function StudentLearningTabs() {
  const [activeTab, setActiveTab] = useState<TabKey>("notes");
  const [lecture, setLecture] = useState<LectureArtifact | null>(null);
  const [liveSession, setLiveSession] = useState<LiveSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [translationLoading, setTranslationLoading] = useState(false);
  const [explained, setExplained] = useState(false);
  const [language, setLanguage] = useState("English");
  const [copied, setCopied] = useState(false);
  const [translated, setTranslated] = useState<Record<TabKey, string[]>>({
    notes: [],
    definitions: [],
    concepts: [],
    questions: []
  });

  useEffect(() => {
    let initialLoad = true;
    const run = async () => {
      try {
        if (initialLoad) setLoading(true);
        const response = await fetch("/api/lectures/latest", { cache: "no-store" });
        const data = (await response.json()) as {
          lecture: LectureArtifact | null;
          liveSession?: LiveSession;
        };
        setLecture(data.lecture);
        setLiveSession(data.liveSession ?? null);
      } finally {
        if (initialLoad) {
          initialLoad = false;
          setLoading(false);
        }
      }
    };
    void run();
    const poll = setInterval(() => {
      void run();
    }, 2500);
    return () => clearInterval(poll);
  }, []);

  const baseContent: Record<TabKey, string[]> = {
    notes: explained ? lecture?.simplifiedNotes ?? lecture?.notes ?? [] : lecture?.notes ?? [],
    definitions: lecture?.definitions ?? [],
    concepts: lecture?.keyConcepts ?? [],
    questions: lecture?.questions ?? []
  };

  const baseContentString = JSON.stringify(baseContent);

  useEffect(() => {
    const run = async () => {
      if (language === "English" || !lecture) {
        setTranslated({ notes: [], definitions: [], concepts: [], questions: [] });
        return;
      }
      setTranslationLoading(true);
      try {
        const next = { notes: [], definitions: [], concepts: [], questions: [] } as Record<
          TabKey,
          string[]
        >;
        for (const key of ["notes", "definitions", "concepts", "questions"] as const) {
          const response = await fetch("/api/lectures/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              items: baseContent[key],
              language
            })
          });
          const data = (await response.json()) as { items?: string[] };
          next[key] = data.items ?? baseContent[key];
        }
        setTranslated(next);
      } finally {
        setTranslationLoading(false);
      }
    };
    void run();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, baseContentString, lecture?.id]);

  const content = language === "English" ? baseContent : translated;

  async function copyNotes() {
    const notes = (content.notes || []).join("\n");
    if (!notes) return;
    await navigator.clipboard.writeText(notes);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  }

  function downloadPdf() {
    const activeItems = content[activeTab];
    const html = `
      <html>
        <head><title>NeuroBoard Export</title></head>
        <body style="font-family: Arial, sans-serif; padding: 24px;">
          <h1>${lecture?.title || "NeuroBoard Notes"}</h1>
          <h3>${tabs.find((t) => t.key === activeTab)?.label || "Content"}</h3>
          <ul>${activeItems.map((item) => `<li style="margin-bottom:8px;">${item}</li>`).join("")}</ul>
        </body>
      </html>
    `;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  }

  useEffect(() => {
    if (!lecture) return;
    const recent = JSON.parse(localStorage.getItem("neuroboard_recent_lectures") || "[]") as string[];
    const next = [lecture.title, ...recent.filter((item) => item !== lecture.title)].slice(0, 8);
    localStorage.setItem("neuroboard_recent_lectures", JSON.stringify(next));
  }, [lecture]);

  return (
    <Card className="mx-auto w-full max-w-4xl">
      <CardHeader>
        <CardTitle>{lecture ? lecture.title : "No lecture processed yet"}</CardTitle>
        <CardDescription>
          {lecture
            ? "Learning content generated from the latest teacher upload."
            : "Ask your teacher to process a lecture on the Teacher Screen."}
        </CardDescription>
        {liveSession?.active ? (
          <div className="mt-2 w-fit rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs text-primary">
            Live lecture active: notes auto-updating
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setExplained((prev) => !prev)}>
            <Sparkles className="mr-2 size-4" />
            {explained ? "Show Original" : "Explain Simply"}
          </Button>
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="h-9 rounded-xl border border-white/15 bg-white/5 px-3 text-sm text-foreground"
          >
            <option>English</option>
            <option>Hindi</option>
            <option>Kannada</option>
            <option>Tamil</option>
            <option>Telugu</option>
          </select>
          <Button size="sm" variant="outline" onClick={downloadPdf}>
            <Download className="mr-2 size-4" />
            Download PDF
          </Button>
          <Button size="sm" variant="outline" onClick={copyNotes}>
            <Copy className="mr-2 size-4" />
            {copied ? "Copied" : "Copy Notes"}
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm transition-all duration-200",
                activeTab === tab.key
                  ? "soft-glow border-primary/50 bg-primary/15 text-primary"
                  : "border-white/10 bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
        {loading || translationLoading ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-muted-foreground">
            {translationLoading ? "Translating content..." : "Loading generated content..."}
          </div>
        ) : (
          <ListCards
            items={content[activeTab]}
            empty="No generated items available yet. Process a lecture first."
          />
        )}
      </CardContent>
    </Card>
  );
}
