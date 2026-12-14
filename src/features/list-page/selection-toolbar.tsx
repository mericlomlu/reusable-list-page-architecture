"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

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
 * pins to the bottom of the viewport so bulk actions stay in reach while
 * scrolling; globals.css pads the main landmark while it's present so it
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
      className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 max-sm:fixed max-sm:inset-x-3 max-sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:z-40 max-sm:mb-0 max-sm:bg-[color-mix(in_oklch,var(--primary)_10%,var(--background))] max-sm:shadow-lg"
    >
      <p className="text-body-sm font-semibold text-foreground">
        {t("selectedCount", { count: selectedCount })}
      </p>
      {pending ? (
        <output className="text-body-sm text-muted-foreground">
          {pendingLabel ?? t("pendingLabel")}
        </output>
      ) : null}
      {allVisibleSelected ? null : (
        <Button
          variant="link"
          size="sm"
          onClick={onSelectAllVisible}
          disabled={pending}
        >
          {t("selectAllOnPage", { count: totalVisible, itemLabel })}
        </Button>
      )}
      <div className="flex-1" />
      <div className="flex items-center gap-2">
        {actions}
        <Button variant="ghost" size="sm" onClick={onClear} disabled={pending}>
          {t("cancel")}
        </Button>
      </div>
    </section>
  );
}
