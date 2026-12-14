import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold outline-none select-none",
    "transition-[color,background-color,border-color,transform] duration-150 ease-out motion-reduce:transition-none",
    "active:translate-y-px motion-reduce:active:translate-y-0 disabled:shadow-none",
    "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-50 aria-busy:opacity-80",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ].join(" "),
  {
    variants: {
      variant: {
        // Raised controls: a soft shadow that disappears into a pressed inset while held.
        default:
          "bg-primary text-primary-foreground shadow-[var(--shadow-raise)] hover:bg-[var(--c-ink-hover)] active:shadow-[var(--shadow-press)]",
        destructive:
          "bg-destructive text-white shadow-[var(--shadow-raise)] hover:bg-destructive/90 active:shadow-[var(--shadow-press)]",
        outline:
          "border border-grid bg-sheet text-ink shadow-[var(--shadow-raise-soft)] hover:border-ink/40 hover:bg-accent active:shadow-[var(--shadow-press)]",
        secondary:
          "bg-secondary text-secondary-foreground shadow-[var(--shadow-raise-soft)] hover:bg-secondary/80 active:shadow-[var(--shadow-press)]",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4 py-2 has-[>svg]:px-3",
        sm: "h-9 gap-1.5 rounded-md px-3",
        lg: "h-12 rounded-md px-6 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  pending = false,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Shows a spinner before the label and marks the button busy. Pair it with `disabled`. */
    pending?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      aria-busy={pending || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {pending && !asChild ? (
        <>
          <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" />
          {children}
        </>
      ) : (
        children
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
