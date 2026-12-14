import Image from "next/image";
import { cn } from "@/lib/utils";
import mark from "./cuadralo-mark.png";

/**
 * The official mark: overlapping squares with a check.
 * Cut from the team's logo file; src/app/icon.png, apple-icon.png and favicon.ico come from the same PNG.
 */
export function LogoMark({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src={mark}
      alt=""
      aria-hidden
      priority={priority}
      sizes="64px"
      className={cn("size-8 shrink-0 object-contain", className)}
    />
  );
}

/**
 * Mark + wordmark, optionally with the tagline. The accessible name is the visible word
 * ("Cuádralo"); the uppercase is only CSS.
 */
export function Logo({ className, tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-[var(--c-brand-navy)]", className)}>
      <LogoMark priority className={tagline ? "size-10" : undefined} />
      <span className="flex flex-col">
        <span className="text-[1.25rem] leading-none font-extrabold tracking-[0.01em] uppercase">Cuádralo</span>
        {tagline ? (
          <span className="mt-1 text-[0.6875rem] leading-none font-semibold tracking-[0.08em] uppercase">
            Que no te metan goles
          </span>
        ) : null}
      </span>
    </span>
  );
}
