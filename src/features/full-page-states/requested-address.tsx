"use client";

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { CloseIcon } from "@/components/icons/nav-icons";
import type { AddressParts } from "@/features/full-page-states/closest-route";
import { cn } from "@/lib/utils";

interface RequestedAddressProps {
  /** Null until the browser provides the address. */
  parts: AddressParts | null;
  note: string;
}

/**
 * The requested path with the part that matches nothing bracketed below it.
 * The bracket is placed in `ch`, so it only fits an address on one line; a
 * longer one underlines the part instead.
 */
export function RequestedAddress({ parts, note }: RequestedAddressProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [isWrapped, setIsWrapped] = useState(false);

  useLayoutEffect(() => {
    const text = textRef.current;
    if (!text?.parentElement) return;
    const observer = new ResizeObserver(() => {
      // Chromium also returns a rect per nested element, so count the lines.
      const lines = Array.from(text.getClientRects(), ({ top }) =>
        Math.round(top),
      );
      setIsWrapped(new Set(lines).size > 1);
    });
    observer.observe(text.parentElement);
    return () => observer.disconnect();
  }, []);

  const hasBracket = parts !== null && !isWrapped;

  return (
    <div
      className="w-full max-w-[720px] font-mono text-[16px] [--address-pad:14px] @min-[600px]:text-[26px] @min-[600px]:[--address-pad:24px]"
      style={
        {
          "--mismatch-from": parts ? [...parts.before].length : 0,
          "--mismatch-length": parts ? [...parts.mismatch].length : 0,
        } as CSSProperties
      }
    >
      <p className="rounded-md border border-query-border bg-query px-[calc(var(--address-pad)-1px)] py-3.5 leading-[1.4] text-query-muted [overflow-wrap:anywhere] @min-[600px]:py-5">
        <span ref={textRef}>
          {parts ? (
            <>
              {parts.before}
              <span
                className={cn(
                  "text-query-foreground",
                  isWrapped &&
                    "underline decoration-destructive decoration-2 underline-offset-4",
                )}
              >
                {parts.mismatch}
              </span>
              {parts.after}
            </>
          ) : (
            "\u00a0"
          )}
        </span>
      </p>
      {hasBracket ? (
        <div
          data-mismatch-bracket
          aria-hidden="true"
          className="mt-1.5 ml-[calc(var(--address-pad)+var(--mismatch-from)*1ch)] h-2.5 w-[calc(var(--mismatch-length)*1ch)] border border-t-0 border-destructive"
        />
      ) : null}
      {/* The spacer shrinks, so a note that starts late stays on the page. */}
      <div className="mt-1.5 flex">
        {hasBracket ? (
          <span className="w-[calc(var(--address-pad)+var(--mismatch-from)*1ch)] min-w-0" />
        ) : null}
        <span
          className={cn(
            "flex shrink-0 items-center gap-1.5 font-sans text-label whitespace-nowrap text-destructive",
            parts === null && "invisible",
          )}
        >
          <CloseIcon className="size-3.5" />
          {note}
        </span>
      </div>
    </div>
  );
}
