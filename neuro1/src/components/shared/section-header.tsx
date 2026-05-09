import { Badge } from "@/components/ui/badge";

interface SectionHeaderProps {
  title: string;
  description: string;
  badge?: string;
}

export function SectionHeader({ title, description, badge }: SectionHeaderProps) {
  return (
    <div className="space-y-3">
      {badge ? <Badge variant="secondary">{badge}</Badge> : null}
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
      <p className="max-w-2xl text-muted-foreground">{description}</p>
    </div>
  );
}
