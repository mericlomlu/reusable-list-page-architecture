"use client";

import { useTranslations } from "next-intl";
import { Fragment, type ReactNode, useTransition } from "react";
import { ChevronRightIcon, RefreshIcon } from "@/components/icons/list-icons";
import { StatusPage } from "@/components/layout/status-page";
import {
  StatusGlyph,
  type StatusShape,
  type StatusTone,
} from "@/components/status/status-glyph";
import { Button } from "@/components/ui/button";
import { stripLocale } from "@/features/full-page-states/address";
import { useBrowserValue } from "@/lib/use-browser-value";
import { cn } from "@/lib/utils";

const readAddress = () =>
  stripLocale(window.location.pathname) + window.location.search;

function readDigest(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  if (!("digest" in error) || typeof error.digest !== "string")
    return undefined;
  return error.digest;
}

interface ErrorTraceProps {
  /** Typed as an Error by Next.js, but any thrown value ends up here. */
  error: unknown;
  retry: () => void;
  /** Passed in because the global error page has no router to link with. */
  homeLink: ReactNode;
}

/**
 * The 500 page: the address survived, the render failed, the page is missing.
 * It claims nothing about the cause, which an error boundary can't know.
 */
export function ErrorTrace({ error, retry, homeLink }: ErrorTraceProps) {
  const t = useTranslations("errors.unexpected");
  const [isRetrying, startRetry] = useTransition();
  const address = useBrowserValue(readAddress, null);
  const digest = readDigest(error);
  const hasQuery = address?.includes("?") ?? false;

  return (
    <StatusPage
      isAlert
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t(hasQuery ? "withQuery" : "withoutQuery")}
    >
      <ol className="flex max-w-[1040px] list-none flex-col @min-[640px]:flex-row">
        <TraceStep
          index="01"
          title={t("address")}
          shape="done"
          tone="success"
          status={t("intact")}
          value={address ?? "\u00a0"}
          note={t(hasQuery ? "queryNote" : "pathNote")}
          className="border-border bg-card"
        />
        <TraceLink />
        <TraceStep
          index="02"
          title={t("render")}
          shape="error"
          tone="destructive"
          status={t("failed")}
          value={digest}
          note={t(digest ? "reference" : "noReference")}
          className="border-destructive bg-card"
        />
        <TraceLink />
        <TraceStep
          index="03"
          title={t("page")}
          shape="queued"
          tone="muted"
          status={t("notShown")}
          note={t("pageNote")}
          className="border-dashed border-input"
        />
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button
          aria-busy={isRetrying}
          onClick={() => {
            if (!isRetrying) startRetry(() => retry());
          }}
        >
          <RefreshIcon
            aria-hidden="true"
            className={cn(isRetrying && "motion-safe:animate-spin")}
          />
          {t(isRetrying ? "retrying" : "retry")}
        </Button>
        {homeLink}
      </div>
    </StatusPage>
  );
}

interface TraceStepProps {
  index: string;
  title: string;
  shape: StatusShape;
  tone: StatusTone;
  status: string;
  value?: string;
  note: string;
  className: string;
}

function TraceStep({
  index,
  title,
  shape,
  tone,
  status,
  value,
  note,
  className,
}: TraceStepProps) {
  return (
    <li
      className={cn(
        "flex min-w-0 flex-col gap-2.5 rounded-lg border p-4 @min-[640px]:flex-1",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-eyebrow tracking-normal text-muted-foreground">
          {index}
        </span>
        <StatusGlyph shape={shape} tone={tone} label={status} />
      </div>
      <h2 className="text-section-title text-foreground">{title}</h2>
      {value ? (
        <span className="rounded-sm bg-muted px-2 py-1.5 font-mono text-[12px] leading-[18px] text-muted-foreground [overflow-wrap:anywhere]">
          <BreakableAddress value={value} />
        </span>
      ) : null}
      <p className="text-caption text-muted-foreground">{note}</p>
    </li>
  );
}

/** Wraps between parameters before it breaks inside one. */
function BreakableAddress({ value }: { value: string }) {
  let offset = 0;
  return value.split(/(?=[&?])/).map((part) => {
    const key = offset;
    offset += part.length;
    return (
      <Fragment key={key}>
        {key > 0 ? <wbr /> : null}
        {part}
      </Fragment>
    );
  });
}

function TraceLink() {
  return (
    <li
      aria-hidden="true"
      className="flex h-7 shrink-0 flex-col items-center text-muted-foreground before:w-px before:flex-1 before:bg-input @min-[640px]:h-auto @min-[640px]:w-7 @min-[640px]:flex-row @min-[640px]:before:h-px @min-[640px]:before:w-auto"
    >
      <ChevronRightIcon className="-mt-[9px] size-3.5 shrink-0 rotate-90 @min-[640px]:mt-0 @min-[640px]:-ml-[9px] @min-[640px]:rotate-0" />
    </li>
  );
}
