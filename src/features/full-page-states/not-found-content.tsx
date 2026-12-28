"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { ChevronRightIcon } from "@/components/icons/list-icons";
import { StatusPage } from "@/components/layout/status-page";
import { buttonVariants } from "@/components/ui/button";
import { type NavItem, navigationConfig } from "@/config/navigation";
import { stripLocale } from "@/features/full-page-states/address";
import {
  findClosestRoute,
  splitAtMismatch,
} from "@/features/full-page-states/closest-route";
import { RequestedAddress } from "@/features/full-page-states/requested-address";
import { Link } from "@/i18n/navigation";
import { useBrowserValue } from "@/lib/use-browser-value";
import { cn } from "@/lib/utils";

const PAGES = navigationConfig.flatMap((group) => group.items);

/** Readable when possible; a malformed escape stays as it was typed. */
function decodePath(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

/**
 * The 404 page. The root not-found page is prerendered once for every
 * address, so the path is only known in the browser.
 */
export function NotFoundContent() {
  const t = useTranslations("errors.notFound");
  const tNav = useTranslations("nav");
  const headingId = useId();
  const pathname = usePathname();
  const path = useBrowserValue(() => decodePath(stripLocale(pathname)), null);

  const match = path === null ? null : findClosestRoute(path, PAGES);
  const parts = path === null ? null : splitAtMismatch(path, match?.href);
  const isLastSegment = parts?.after === "" && !parts.mismatch.includes("/");

  return (
    <StatusPage
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={
        match
          ? t(isLastSegment ? "matched" : "matchedElsewhere")
          : t("unmatched")
      }
    >
      <RequestedAddress key={path} parts={parts} note={t("note")} />
      <section
        aria-labelledby={headingId}
        className="flex max-w-[720px] flex-col gap-2"
      >
        <h2 id={headingId} className="text-label text-muted-foreground">
          {match ? t("closest") : t("all")}
        </h2>
        <ul className="list-none overflow-hidden rounded-lg border border-border bg-card">
          {(match ? [match] : PAGES).map((page) => (
            <PageRow key={page.href} page={page} label={tNav(page.labelKey)} />
          ))}
        </ul>
      </section>
      <div className="flex flex-wrap gap-2">
        {match ? (
          <Link href={match.href} className={cn(buttonVariants())}>
            {t("go", { page: tNav(match.labelKey) })}
            <ChevronRightIcon aria-hidden="true" />
          </Link>
        ) : null}
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: match ? "outline" : "default" }),
          )}
        >
          {t("home")}
        </Link>
      </div>
    </StatusPage>
  );
}

function PageRow({ page, label }: { page: NavItem; label: string }) {
  const Icon = page.icon;
  return (
    <li className="border-t border-border first:border-t-0">
      <Link
        href={page.href}
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 transition-colors duration-80 ease-in-out hover:bg-muted/55 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <Icon className="size-4 text-muted-foreground" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-record-title text-foreground">{label}</span>
          <span className="font-mono text-meta leading-[22px] text-muted-foreground [overflow-wrap:anywhere]">
            {page.href}
          </span>
        </span>
        <ChevronRightIcon className="size-4 text-muted-foreground" />
      </Link>
    </li>
  );
}
