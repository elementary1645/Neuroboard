export interface LiveSession {
  active: boolean;
  title: string;
  transcript: string;
  updatedAt: string | null;
  lastProcessedLength?: number;
}

export interface LectureArtifact {
  id: string;
  createdAt: string;
  title: string;
  fileName: string;
  transcript: string;
  notes: string[];
  definitions: string[];
  keyConcepts: string[];
  questions: string[];
  simplifiedNotes: string[];
  source: "upload" | "live";
}
