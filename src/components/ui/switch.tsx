import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * On/off switch: a native checkbox (keeps forms, labels and keyboard as they are) drawn as a
 * sunken track with a raised knob. When on, the track turns paid green with a soft glow.
 */
export function Switch({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <input
      type="checkbox"
      role="switch"
      className={cn(
        "relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-[var(--c-well)] outline-none",
        "border border-input shadow-[var(--shadow-well)]",
        "transition-[background-color,border-color] duration-200 ease-out motion-reduce:transition-none",
        "before:absolute before:top-[3px] before:left-[3px] before:size-5 before:rounded-full before:bg-sheet before:content-['']",
        "before:shadow-[var(--shadow-raise-soft)] before:transition-transform before:duration-200 before:ease-[var(--ease-settle)]",
        "motion-reduce:before:transition-none",
        "checked:border-paid-ink checked:bg-paid checked:shadow-[0_0_0_4px_rgb(47_191_113_/_0.18)] checked:before:translate-x-5",
        "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
