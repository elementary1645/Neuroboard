import Link from "next/link";
import { Brain } from "lucide-react";
import { MotionWrapper } from "@/components/shared/motion-wrapper";

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen px-4 py-4 md:px-6 md:py-6">
      <header className="glass-card mx-auto mb-6 flex w-full max-w-5xl items-center justify-between rounded-2xl px-4 py-3">
        <Link href="/teacher" className="flex items-center gap-2">
          <div className="rounded-lg bg-primary/20 p-2 text-primary">
            <Brain className="size-4" />
          </div>
          <span className="text-sm font-medium">NeuroBoard MVP</span>
        </Link>
        <nav className="flex gap-2">
          <Link href="/teacher" className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-white/10 hover:text-foreground">
            Teacher
          </Link>
          <Link href="/student" className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-white/10 hover:text-foreground">
            Student
          </Link>
          <Link href="/profile" className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-white/10 hover:text-foreground">
            Profile
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl">
        <MotionWrapper>{children}</MotionWrapper>
      </main>
    </div>
  );
}
