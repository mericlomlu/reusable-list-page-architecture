"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SelectionToolbarProps {
  selectedCount: number;
  totalVisible: number;
  itemLabel: string;
  onSelectAllVisible: () => void;
  onClear: () => void;
  actions: ReactNode;
  pending?: boolean;
  pendingLabel?: string;
}

/**
 * Shown only while records are selected. Selection is always scoped to the
 * currently visible page, so "select all" never implies pages beyond it.
 * `pending` disables every selection-changing control so an in-flight bulk
 * action can't race with a selection change. Below the `sm` breakpoint it
 * pins to the bottom of the viewport (inverted, like the desktop bar, so
 * it reads as a mode rather than content) so bulk actions stay in reach; globals.css pads the main landmark while it's present so it
 * never covers the last row or the pagination.
 */
export function SelectionToolbar({
  selectedCount,
  totalVisible,
  itemLabel,
  onSelectAllVisible,
  onClear,
  actions,
  pending = false,
  pendingLabel,
}: SelectionToolbarProps) {
  const t = useTranslations("listPage.selectionToolbar");
  if (selectedCount === 0) return null;

  const allVisibleSelected = selectedCount >= totalVisible;

  return (
    <section
      aria-label={t("ariaLabel")}
      aria-busy={pending}
      data-selection-toolbar=""
      className={cn(
        "mb-3 flex flex-wrap items-center gap-2 rounded-md bg-foreground py-1.5 pr-1.5 pl-3 text-background",
        // Actions are outline Buttons (some rendered through menu triggers,
        // which replace data-slot), so match the outline variant's classes.
        // The one primary action keeps its cobalt.
        "[&_button]:focus-visible:outline-background",
        "[&_button[class*=border-input]]:border-background/50 [&_button[class*=border-input]]:bg-transparent [&_button[class*=border-input]]:text-background [&_button[class*=border-input]]:hover:bg-background/15",
        // Below sm: pinned to the viewport bottom, 40px buttons, safe area.
        "max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:mb-0 max-sm:rounded-none max-sm:rounded-t-lg max-sm:px-3 max-sm:pt-2 max-sm:pb-[calc(0.5rem+env(safe-area-inset-bottom))] max-sm:shadow-sheet",
      )}
    >
      <p className="font-mono text-meta tabular-nums">
        {t("selectedCount", { count: selectedCount })}
      </p>
      <Button
        variant="ghost"
        size="sm"
        onClick={onClear}
        disabled={pending}
        className="text-background hover:bg-background/15"
      >
        {t("cancel")}
      </Button>
      {allVisibleSelected ? null : (
        <Button
          variant="link"
          size="sm"
          onClick={onSelectAllVisible}
          disabled={pending}
          className="text-background"
        >
          {t("selectAllOnPage", { count: totalVisible, itemLabel })}
        </Button>
      )}
      {pending ? (
        <output className="text-caption text-background/75">
          {pendingLabel ?? t("pendingLabel")}
        </output>
      ) : null}
      <div className="flex-1 max-sm:hidden" />
      <div className="flex items-center gap-2 max-sm:basis-full max-sm:flex-wrap max-sm:*:h-10 max-sm:*:flex-1">
        {actions}
      </div>
    </section>
  );
}
