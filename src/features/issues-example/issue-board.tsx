"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { CloseIcon } from "@/components/icons/nav-icons";
import { Button } from "@/components/ui/button";
import { IssueGridCard } from "@/features/issues-example/issue-grid-card";
import { IssueListRow } from "@/features/issues-example/issue-list-row";
import { IssueTable } from "@/features/issues-example/issue-table";
import type { IssueRecord } from "@/features/issues-example/types";
import {
  downloadJson,
  selectVisibleRecords,
  serializeRecords,
} from "@/features/list-page/export-json";
import {
  LIST_CONTAINER_CLASS_NAME,
  RESULTS_GRID_CLASS_NAME,
} from "@/features/list-page/results-view";
import { SelectionToolbar } from "@/features/list-page/selection-toolbar";
import type { ViewMode } from "@/features/list-page/types";
import { useSelection } from "@/features/list-page/use-selection";
import { cn } from "@/lib/utils";

const EXPORT_FILE_NAME = "issues.json";

interface IssueBoardProps {
  records: readonly IssueRecord[];
  view: ViewMode;
}

interface Feedback {
  /** Counts exports, so that repeating one is announced again. */
  readonly attempt: number;
  readonly type: "success" | "error";
  readonly message: string;
}

export function IssueBoard({ records, view }: IssueBoardProps) {
  const t = useTranslations("issuesExample");
  const selection = useSelection();
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const visibleIds = records.map((record) => record.id);
  const allSelected =
    selection.selectedCount > 0 && selection.selectedCount >= visibleIds.length;
  const someSelected = selection.selectedCount > 0 && !allSelected;

  function showFeedback(type: Feedback["type"], message: string) {
    setFeedback((current) => ({
      attempt: (current?.attempt ?? 0) + 1,
      type,
      message,
    }));
  }

  function exportSelected() {
    const selected = selectVisibleRecords(records, selection.selectedIds);
    try {
      downloadJson(serializeRecords(selected), EXPORT_FILE_NAME);
      showFeedback(
        "success",
        t("board.exportSuccess", { count: selected.length }),
      );
    } catch {
      showFeedback("error", t("board.exportError"));
    }
  }

  return (
    <>
      {/* Always present, so that screen readers announce what appears in it. */}
      <div aria-live="polite">
        {feedback ? (
          <div
            key={feedback.attempt}
            className={cn(
              "mb-3.5 flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-body-sm",
              feedback.type === "error"
                ? "border-destructive/30 bg-destructive/5 text-destructive"
                : "border-success/30 bg-success/10 text-foreground",
            )}
          >
            <p>{feedback.message}</p>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="-m-1 shrink-0 rounded-full p-1.5 text-current hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              <CloseIcon className="size-3" />
              <span className="sr-only">{t("board.dismiss")}</span>
            </button>
          </div>
        ) : null}
      </div>
      <SelectionToolbar
        selectedCount={selection.selectedCount}
        totalVisible={visibleIds.length}
        itemLabel={t("itemLabel")}
        onSelectAllVisible={() => selection.selectAll(visibleIds)}
        onClear={selection.clear}
        actions={
          <Button variant="default" size="sm" onClick={exportSelected}>
            {t("board.exportJson")}
          </Button>
        }
      />
      <p aria-live="polite" className="sr-only">
        {t("board.selectedLiveRegion", {
          selected: selection.selectedCount,
          total: visibleIds.length,
        })}
      </p>
      {view === "grid" ? (
        <ul
          aria-label={t("results.listAriaLabel")}
          className={RESULTS_GRID_CLASS_NAME}
        >
          {records.map((record) => (
            <IssueGridCard
              key={record.id}
              record={record}
              selected={selection.isSelected(record.id)}
              onToggle={() => selection.toggle(record.id)}
            />
          ))}
        </ul>
      ) : (
        <>
          <IssueTable
            className="hidden md:block"
            records={records}
            isSelected={selection.isSelected}
            onToggle={selection.toggle}
            allSelected={allSelected}
            someSelected={someSelected}
            onToggleAll={() => {
              if (allSelected) {
                selection.clear();
              } else {
                selection.selectAll(visibleIds);
              }
            }}
          />
          {/* Below 768px the table becomes list rows: never scroll a table
              sideways on a phone. The selection bar's "Select all" covers the
              header checkbox. */}
          <div className={`${LIST_CONTAINER_CLASS_NAME} md:hidden`}>
            <ul
              aria-label={t("results.listAriaLabel")}
              className="flex list-none flex-col"
            >
              {records.map((record) => (
                <IssueListRow
                  key={record.id}
                  record={record}
                  selected={selection.isSelected(record.id)}
                  onToggle={() => selection.toggle(record.id)}
                />
              ))}
            </ul>
          </div>
        </>
      )}
    </>
  );
}
