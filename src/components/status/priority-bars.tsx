import {
  STATUS_TONE_CLASS,
  type StatusTone,
} from "@/components/status/status-glyph";
import { cn } from "@/lib/utils";

export type PriorityLevel = 1 | 2 | 3;

const BAR_HEIGHTS = ["h-[5px]", "h-2", "h-3"] as const;

interface PriorityBarsProps {
  /** Filled bars: 3 high, 2 medium, 1 low. The count reads without color. */
  level: PriorityLevel;
  tone: StatusTone;
  /** The translated priority word, always visible. */
  label: string;
  className?: string;
}

/** Signal bars plus the word (Datum PriorityLabel). */
export function PriorityBars({
  level,
  tone,
  label,
  className,
}: PriorityBarsProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-caption font-medium text-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex h-3 shrink-0 items-end gap-0.5",
          STATUS_TONE_CLASS[tone],
        )}
      >
        {BAR_HEIGHTS.map((height, index) => (
          <span
            key={height}
            className={cn(
              "block w-[3px] rounded-[1px]",
              height,
              index < level ? "bg-current" : "bg-border",
            )}
          />
        ))}
      </span>
      {label}
    </span>
  );
}
