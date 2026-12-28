import type { ReactElement } from "react";
import { cn } from "@/lib/utils";

/**
 * Datum status shapes. The shape carries the meaning; the tone repeats it.
 * Shapes follow `docs/design/datum/components/StatusBadge.md`.
 */
export type StatusShape =
  | "open"
  | "progress"
  | "done"
  | "queued"
  | "building"
  | "error"
  | "canceled"
  | "minor"
  | "major";

export type StatusTone =
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "muted";

export const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  primary: "text-primary-text",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  muted: "text-muted-foreground",
};

// Marks drawn on top of a filled shape use the card ground so they read as
// cut-outs in both themes.
const CUTOUT = "stroke-card";

const RING = <circle cx={8} cy={8} r={6.25} />;

const SHAPES: Record<StatusShape, ReactElement> = {
  open: RING,
  progress: (
    <>
      {RING}
      <path
        d="M8 1.75a6.25 6.25 0 0 1 0 12.5z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  done: (
    <>
      <circle cx={8} cy={8} r={7} fill="currentColor" stroke="none" />
      <path d="M5 8.25l2 2 4-4.5" className={CUTOUT} />
    </>
  ),
  queued: <circle cx={8} cy={8} r={6.25} strokeDasharray="2.2 2.6" />,
  building: (
    <>
      {RING}
      <path d="M8 4.5V8l2.25 1.5" />
    </>
  ),
  error: (
    <>
      <path
        d="M5.4 1.75h5.2l3.65 3.65v5.2l-3.65 3.65H5.4L1.75 10.6V5.4z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M6 6l4 4M10 6l-4 4" className={CUTOUT} />
    </>
  ),
  canceled: (
    <>
      {RING}
      <path d="M3.6 12.4l8.8-8.8" />
    </>
  ),
  minor: <path d="M8 13V3.5M4 7.5l4-4 4 4" />,
  major: (
    <>
      <path d="M8 1.75 14.5 13.5h-13z" fill="currentColor" stroke="none" />
      <path d="M8 6.5v3M8 11.6h.01" className={CUTOUT} />
    </>
  ),
};

export interface StatusGlyphProps {
  shape: StatusShape;
  tone: StatusTone;
  /** The translated status word. Always rendered: visibly, or for screen readers in `compact`. */
  label: string;
  /** Hide the word visually; it stays in `title` and for screen readers. */
  compact?: boolean;
  size?: number;
  className?: string;
  /** Classes for the word, e.g. to hide it only in narrow containers. */
  labelClassName?: string;
}

/** How a status is shown; its meaning comes from the domain component. */
export type StatusGlyphDisplayProps = Pick<
  StatusGlyphProps,
  "compact" | "labelClassName" | "className"
>;

/**
 * A status as glyph + word. Only the glyph is tinted; the label stays
 * `foreground`. Status is never conveyed by color alone.
 */
export function StatusGlyph({
  shape,
  tone,
  label,
  compact = false,
  size = 14,
  className,
  labelClassName,
}: StatusGlyphProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-caption font-medium text-foreground",
        className,
      )}
      title={compact ? label : undefined}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={cn("shrink-0", STATUS_TONE_CLASS[tone])}
      >
        {SHAPES[shape]}
      </svg>
      <span className={compact ? "sr-only" : labelClassName}>{label}</span>
    </span>
  );
}
