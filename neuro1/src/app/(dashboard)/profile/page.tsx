import { ProfileSummary } from "@/components/features/profile-summary";

export const dynamic = "force-dynamic";

export default function ProfilePage() {
  return (
    <div className="space-y-8 py-8 md:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">Profile</h1>
        <p className="mt-3 text-muted-foreground">
          Lightweight teacher and student profile overview.
        </p>
      </div>
      <ProfileSummary />
    </div>
  );
}
