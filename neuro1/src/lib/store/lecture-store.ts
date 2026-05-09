import { LectureArtifact, LiveSession } from "@/types/lecture";

interface NeuroboardStore {
  lectures: LectureArtifact[];
  liveSession: LiveSession;
}

declare global {
  // eslint-disable-next-line no-var
  var __neuroboardStore: NeuroboardStore | undefined;
}

function getStore(): NeuroboardStore {
  if (!globalThis.__neuroboardStore) {
    globalThis.__neuroboardStore = {
      lectures: [],
      liveSession: {
        active: false,
        title: "",
        transcript: "",
        updatedAt: null
      }
    };
  }
  return globalThis.__neuroboardStore;
}

export function addLecture(lecture: LectureArtifact): LectureArtifact {
  const store = getStore();
  store.lectures.unshift(lecture);
  return lecture;
}

export function getLatestLecture(): LectureArtifact | null {
  const store = getStore();
  return store.lectures[0] ?? null;
}

export function getLectures(): LectureArtifact[] {
  const store = getStore();
  return store.lectures;
}

export function updateLatestLecture(lecture: LectureArtifact): LectureArtifact {
  const store = getStore();
  if (store.lectures.length === 0) {
    store.lectures.unshift(lecture);
    return lecture;
  }
  if (store.lectures[0].source === "live" && lecture.source === "live") {
    lecture.id = store.lectures[0].id;
  }
  store.lectures[0] = lecture;
  return lecture;
}

export function startLiveSession(title: string) {
  const store = getStore();
  store.liveSession = {
    active: true,
    title: title.trim() || "Live Lecture",
    transcript: "",
    updatedAt: new Date().toISOString()
  };
  return store.liveSession;
}

export function appendLiveTranscript(chunk: string) {
  const store = getStore();
  const clean = chunk.trim();
  if (!clean) return store.liveSession;
  store.liveSession.transcript = `${store.liveSession.transcript} ${clean}`.trim();
  store.liveSession.updatedAt = new Date().toISOString();
  return store.liveSession;
}

export function stopLiveSession() {
  const store = getStore();
  store.liveSession.active = false;
  store.liveSession.updatedAt = new Date().toISOString();
  return store.liveSession;
}

export function getLiveSession() {
  const store = getStore();
  return store.liveSession;
}
