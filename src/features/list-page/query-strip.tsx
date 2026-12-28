"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { CopyIcon, LinkIcon } from "@/components/icons/list-icons";
import { Button } from "@/components/ui/button";
import { getPathname, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type CopyStatus = "idle" | "copied" | "failed";

interface ChangeState {
  previous: string;
  changedKeys: ReadonlySet<string>;
  version: number;
}

/** Keys whose values differ between two query strings (added or edited). */
function getChangedKeys(previous: string, current: string): Set<string> {
  const before = new URLSearchParams(previous);
  const after = new URLSearchParams(current);
  const changed = new Set<string>();
  for (const key of new Set(after.keys())) {
    const was = before.getAll(key).join("\u0000");
    const now = after.getAll(key).join("\u0000");
    if (was !== now) changed.add(key);
  }
  return changed;
}

interface QueryStripViewProps {
  /** Path without the locale prefix, as `usePathname` returns it. */
  path: string;
  pairs: readonly (readonly [string, string])[];
  /** Keys to highlight. */
  changedKeys: ReadonlySet<string>;
  /** `flash` fades the highlight out; `static` keeps it (sample URLs). */
  highlight?: "flash" | "static";
  /** Bumped on each change so the flash animation restarts. */
  version?: number;
  /** The absolute URL "Copy link" writes to the clipboard. */
  getCopyUrl: () => string;
}

function QueryStripView({
  path,
  pairs,
  changedKeys,
  highlight = "flash",
  version = 0,
  getCopyUrl,
}: QueryStripViewProps) {
  const t = useTranslations("listPage.queryStrip");

  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  useEffect(() => {
    if (copyStatus === "idle") return;
    const timeout = window.setTimeout(() => setCopyStatus("idle"), 2000);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(getCopyUrl());
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  return (
    <div className="flex items-start gap-3 rounded-md border border-query-border bg-query py-1.5 pr-1.5 pl-3 text-query-foreground">
      <LinkIcon
        aria-hidden="true"
        className="mt-[5px] size-3.5 shrink-0 text-query-muted"
      />
      <p className="min-w-0 flex-1 py-0.5 font-mono text-query [overflow-wrap:anywhere]">
        <span className="sr-only">{t("label")} </span>
        <span className="text-query-muted">{path}</span>
        {pairs.length === 0 ? (
          // inline-block: wrap as a phrase, never mid-word ("Para|metre").
          <span className="ml-2 inline-block font-sans text-query-muted [overflow-wrap:normal]">
            {t("empty")}
          </span>
        ) : (
          pairs.map(([key, value], index) => {
            const isChanged = changedKeys.has(key);
            const flashes = isChanged && highlight === "flash";
            return (
              <span
                // A new key per change restarts the highlight animation.
                key={`${index}-${key}=${value}-${flashes ? version : 0}`}
                // Wrap between parameters, not inside them; overflow-wrap
                // still breaks a single parameter longer than the strip.
                className="inline-block max-w-full"
              >
                <span className="text-query-muted">
                  {index === 0 ? "?" : "&"}
                </span>
                <span
                  data-changed={isChanged ? highlight : undefined}
                  className={cn(
                    "rounded-xs px-px",
                    flashes &&
                      "motion-safe:animate-query-token motion-reduce:underline motion-reduce:decoration-query-value motion-reduce:decoration-2 motion-reduce:underline-offset-3",
                    isChanged && highlight === "static" && "bg-query-changed",
                  )}
                >
                  <span className="text-query-foreground">
                    {encodeURIComponent(key)}
                  </span>
                  <span className="text-query-muted">=</span>
                  <span className="text-query-value">
                    {new URLSearchParams([["", value]]).toString().slice(1)}
                  </span>
                </span>
              </span>
            );
          })
        )}
      </p>
      <Button
        type="button"
        variant="query"
        size="sm"
        onClick={copyLink}
        className="shrink-0"
      >
        <CopyIcon aria-hidden="true" />
        {copyStatus === "copied" ? (
          t("copied")
        ) : copyStatus === "failed" ? (
          t("copyFailed")
        ) : (
          <>
            <span aria-hidden="true" className="sm:hidden">
              {t("copyShort")}
            </span>
            <span className="max-sm:sr-only">{t("copy")}</span>
          </>
        )}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copyStatus === "copied"
          ? t("copiedAnnouncement")
          : copyStatus === "failed"
            ? t("copyFailed")
            : ""}
      </span>
    </div>
  );
}

/**
 * Shows the list's state the way the architecture stores it: as the URL.
 * Each parameter the user just changed is briefly highlighted, so every
 * search, filter, sort, view, and page change is visibly a URL change.
 * Copy link hands over the exact state, which is the point of keeping it
 * in the URL.
 */
export function QueryStrip() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  // Diff against the previous query during render (React's "storing
  // information from previous renders" pattern) so highlights appear in
  // the same paint as the new URL, with no effect-driven flicker.
  const [change, setChange] = useState<ChangeState>({
    previous: query,
    changedKeys: new Set(),
    version: 0,
  });
  if (change.previous !== query) {
    setChange({
      previous: query,
      changedKeys: getChangedKeys(change.previous, query),
      version: change.version + 1,
    });
  }

  return (
    <QueryStripView
      path={pathname}
      pairs={[...searchParams.entries()]}
      changedKeys={change.changedKeys}
      version={change.version}
      getCopyUrl={() => window.location.href}
    />
  );
}

interface SampleQueryStripProps {
  /** A list URL without the locale prefix, e.g. `/examples/issues?status=open`. */
  href: string;
  /** Keys shown as "just changed", without fading. */
  highlightKeys?: readonly string[];
}

/**
 * The same strip printing a fixed sample URL, for the Overview and
 * Reference pages. Copy link copies that sample in the current locale.
 */
export function SampleQueryStrip({
  href,
  highlightKeys = [],
}: SampleQueryStripProps) {
  const locale = useLocale();
  const [path, query = ""] = href.split("?");

  return (
    <QueryStripView
      path={path}
      pairs={[...new URLSearchParams(query).entries()]}
      changedKeys={new Set(highlightKeys)}
      highlight="static"
      getCopyUrl={() =>
        new URL(getPathname({ href, locale }), window.location.origin).href
      }
    />
  );
}

/** Server-safe placeholder while the search params resolve. */
export function QueryStripFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-[42px] rounded-md border border-query-border bg-query"
    />
  );
}
