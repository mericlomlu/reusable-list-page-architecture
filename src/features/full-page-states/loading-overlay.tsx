"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "@/i18n/navigation";
import { APP_ROOT_ID } from "@/lib/app-root";
import { useBrowserValue } from "@/lib/use-browser-value";

/**
 * Fast loads finish before this and never flash the overlay. React keeps a
 * loading page up for at least 300 ms, so a shorter delay flashes every time.
 */
const SHOW_DELAY_MS = 400;

/**
 * Covers the app while a page opens. It sits outside the app wrapper, which
 * turns `inert`: a veil alone would stop the pointer but not the keyboard.
 */
export function LoadingOverlay({ label }: { label: string }) {
  const isInBrowser = useBrowserValue(() => true, false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsVisible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (!isInBrowser) return null;

  return createPortal(
    // Present before its text, so screen readers announce the text once.
    <output>{isVisible ? <LoadingVeil label={label} /> : null}</output>,
    document.body,
  );
}

function LoadingVeil({ label }: { label: string }) {
  const path = usePathname();

  useLayoutEffect(() => {
    const app = document.getElementById(APP_ROOT_ID);
    if (!app) return;
    const focused = document.activeElement;
    app.inert = true;
    return () => {
      app.inert = false;
      const isFocusFree =
        document.activeElement === null ||
        document.activeElement === document.body;
      if (
        isFocusFree &&
        focused instanceof HTMLElement &&
        focused.isConnected
      ) {
        focused.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    // Above the z-50 popups, which can still open before the veil shows.
    <span
      data-loading-overlay
      className="loading-veil fixed inset-0 z-60 flex cursor-progress items-center justify-center p-4 text-foreground motion-safe:animate-loading-veil"
    >
      <span className="flex max-w-[440px] flex-col items-center gap-8 text-center">
        <LoadingMark />
        <span className="flex max-w-full flex-col gap-2">
          <span className="text-[24px] leading-[30px] font-semibold tracking-[-0.01em] sm:text-[26px] sm:leading-8">
            {label}
          </span>
          <span
            aria-hidden="true"
            className="font-mono text-[16px] leading-6 [overflow-wrap:anywhere]"
          >
            {path}
          </span>
        </span>
      </span>
    </span>
  );
}

const ROW_CLASS =
  "origin-left [transform-box:fill-box] motion-safe:animate-loading-row";

/** The list/arch mark with a thinner frame, its rows filling in turn. */
function LoadingMark() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="size-36 sm:size-44"
    >
      <rect
        x={0.3}
        y={0.3}
        width={19.4}
        height={19.4}
        rx={2.5}
        stroke="currentColor"
        strokeWidth={0.6}
      />
      <rect
        x={5}
        y={5}
        width={10}
        height={2.25}
        className={`fill-foreground ${ROW_CLASS}`}
      />
      <rect
        x={5}
        y={8.9}
        width={10}
        height={2.25}
        className={`fill-primary ${ROW_CLASS} [animation-delay:160ms]`}
      />
      <rect
        x={5}
        y={12.75}
        width={6.5}
        height={2.25}
        className={`fill-foreground ${ROW_CLASS} [animation-delay:320ms]`}
      />
    </svg>
  );
}
