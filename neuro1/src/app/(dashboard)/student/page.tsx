import { StudentLearningTabs } from "@/components/features/student-learning-tabs";

export const dynamic = "force-dynamic";

export default function StudentPage() {
  return (
    <div className="space-y-8 py-8 md:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">NeuroBoard Student</h1>
        <p className="mt-3 text-muted-foreground">
          Read your generated lecture learning content in a focused, distraction-free view.
        </p>
      </div>
      <StudentLearningTabs />
    </div>
  );
}
