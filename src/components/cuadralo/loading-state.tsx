import { cn } from "@/lib/utils";
import { LogoMark } from "./logo";

/** Full-area loading message: the mark breathes softly (static with reduced motion). */
export function LoadingState({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" className={cn("flex flex-col items-center gap-3 px-6 py-20 text-center text-muted-foreground", className)}>
      <LogoMark className="cq-breathe size-9" />
      <p>{children}</p>
    </div>
  );
}
