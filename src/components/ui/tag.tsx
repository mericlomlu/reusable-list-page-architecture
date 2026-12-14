import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Datum Tag: a mono, outlined label for raw, untranslated values (issue
 * labels, branches, dependency types). Neutral on purpose: tags are data,
 * not states, so they never take a status color.
 */
export function Tag({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex h-5 max-w-full items-center rounded-xs border border-border px-1.5 font-mono text-[11px] leading-4 whitespace-nowrap text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
