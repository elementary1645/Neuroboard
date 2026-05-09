"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, WandSparkles, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type SpeechRecognitionType = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionType;

type SpeechRecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

export function LiveClassroomPanel() {
  const recognitionRef = useRef<SpeechRecognitionType | null>(null);
  const [recording, setRecording] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const [title, setTitle] = useState("Live Lecture");
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processedMessage, setProcessedMessage] = useState<string | null>(null);
  const sendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) {
      setUnsupported(true);
      return;
    }
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalChunk = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const phrase = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) {
          finalChunk += `${phrase} `;
        } else {
          interim += phrase;
        }
      }
      if (finalChunk) {
        setTranscript((prev) => `${prev}${finalChunk}`.trim());
        if (sendTimerRef.current) {
          clearTimeout(sendTimerRef.current);
        }
        sendTimerRef.current = setTimeout(async () => {
          try {
            await fetch("/api/lectures/live", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "chunk",
                title,
                chunk: finalChunk
              })
            });
          } catch {
            // Keep UI responsive even on transient network errors.
          }
        }, 250);
      }
      setInterimText(interim);
    };

    recognition.onerror = () => {
      setError("Live transcription encountered an error. You can retry recording.");
      setRecording(false);
    };

    recognition.onend = () => {
      setRecording(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;

    return () => {
      if (sendTimerRef.current) {
        clearTimeout(sendTimerRef.current);
      }
    };
  }, []);

  function startRecording() {
    setError(null);
    setProcessedMessage(null);
    if (!recognitionRef.current) return;
    void fetch("/api/lectures/live", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", title })
    });
    recognitionRef.current.start();
    setRecording(true);
  }

  function stopRecording() {
    if (!recognitionRef.current) return;
    recognitionRef.current.stop();
    setRecording(false);
    void fetch("/api/lectures/live", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "stop" })
    });
  }

  async function processLiveTranscript() {
    if (!transcript.trim()) return;
    setProcessing(true);
    setError(null);
    setProcessedMessage(null);
    try {
      const response = await fetch("/api/lectures/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "process", title })
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Failed to process live transcript.");
      }
      setProcessedMessage("Live transcript processed successfully. Student notes updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Live processing failed.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Card className="soft-glow">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Waves className="size-4 text-primary" />
          Live Classroom Mode
        </CardTitle>
        <CardDescription>
          Optional live transcription while teaching. Upload flow remains unchanged.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Live lecture title"
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={startRecording} disabled={recording || unsupported}>
            <Mic className="mr-2 size-4" />
            Start Recording
          </Button>
          <Button variant="outline" onClick={stopRecording} disabled={!recording || unsupported}>
            <Square className="mr-2 size-4" />
            Stop Recording
          </Button>
          <Button
            variant="secondary"
            onClick={processLiveTranscript}
            disabled={recording || unsupported || !transcript.trim() || processing}
          >
            {processing ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <WandSparkles className="mr-2 size-4" />
                Process Live Transcript
              </>
            )}
          </Button>
        </div>
        {unsupported ? (
          <p className="text-sm text-amber-300">
            Live transcription is not supported in this browser. Use Chrome/Edge for Web Speech API.
          </p>
        ) : null}
        {error ? <p className="text-sm text-red-300">{error}</p> : null}
        {processedMessage ? <p className="text-sm text-emerald-300">{processedMessage}</p> : null}
        <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-relaxed text-muted-foreground">
          <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
            Live Transcript
          </p>
          {transcript || interimText ? `${transcript} ${interimText}`.trim() : "No live transcript yet."}
        </div>
      </CardContent>
    </Card>
  );
}
