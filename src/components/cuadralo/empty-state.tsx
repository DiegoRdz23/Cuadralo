import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid-paper flex flex-col items-start gap-3 rounded-lg border p-8", className)}>
      <span className="rounded-md border bg-sheet p-2 text-ink">
        <Icon aria-hidden className="size-5" />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-prose text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}
