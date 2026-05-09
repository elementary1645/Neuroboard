import { UploadLectureForm } from "@/components/features/upload-lecture-form";
import { LiveClassroomPanel } from "@/components/features/live-classroom-panel";

export const dynamic = "force-dynamic";

export default function TeacherPage() {
  return (
    <div className="space-y-8 py-8 md:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">NeuroBoard Teacher</h1>
        <p className="mt-3 text-muted-foreground">
          Upload lecture media and generate clean AI learning notes for students.
        </p>
      </div>
      <UploadLectureForm />
      <div className="mx-auto w-full max-w-3xl">
        <LiveClassroomPanel />
      </div>
    </div>
  );
}
