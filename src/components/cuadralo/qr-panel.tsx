import QRCode from "qrcode";
import { cn } from "@/lib/utils";

/**
 * Renders a CoDi qrString as an inline SVG (no network, no image from pey).
 * Server-renderable: the matrix is computed synchronously.
 */
export function QrCode({ value, size = 300, className }: { value: string; size?: number; className?: string }) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
  const n = modules.size;
  const quiet = 2;
  const dim = n + quiet * 2;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (modules.get(y, x)) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  return (
    <svg
      viewBox={`0 0 ${dim} ${dim}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={cn("block h-auto max-w-full", className)}
      role="img"
      aria-label="Código QR de cobro CoDi"
    >
      <rect width={dim} height={dim} fill="#ffffff" />
      <path d={d} fill="var(--c-ink)" />
    </svg>
  );
}

/** QR on a "sheet" over graph paper, with optional caption. */
export function QrPanel({
  value,
  caption,
  size = 300,
  className,
}: {
  value: string;
  caption?: React.ReactNode;
  size?: number;
  className?: string;
}) {
  return (
    <figure className={cn("grid-paper inline-flex flex-col items-center gap-4 rounded-xl border p-3 sm:p-6", className)}>
      <div className="rounded-lg bg-sheet p-3 shadow-sheet">
        <QrCode value={value} size={size} />
      </div>
      {caption ? <figcaption className="max-w-[18rem] text-center text-sm text-muted-foreground">{caption}</figcaption> : null}
    </figure>
  );
}
