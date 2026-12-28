"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { DownloadIcon, InfoIcon } from "@/components/icons/list-icons";
import { CloseIcon } from "@/components/icons/nav-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BulkUpdateIssuesError,
  bulkUpdateIssueStatus,
} from "@/features/issues-example/bulk-actions";
import { BULK_STATUS_VALUES } from "@/features/issues-example/config";
import { IssueGridCard } from "@/features/issues-example/issue-grid-card";
import { IssueListRow } from "@/features/issues-example/issue-list-row";
import { IssueTable } from "@/features/issues-example/issue-table";
import type { IssueRecord, IssueStatus } from "@/features/issues-example/types";
import { parseDemoState } from "@/features/list-page/demo-state";
import {
  LIST_CONTAINER_CLASS_NAME,
  RESULTS_GRID_CLASS_NAME,
} from "@/features/list-page/results-view";
import { SelectionToolbar } from "@/features/list-page/selection-toolbar";
import type { ViewMode } from "@/features/list-page/types";
import { useSelection } from "@/features/list-page/use-selection";
import { downloadJson } from "@/lib/download-json";
import { cn } from "@/lib/utils";

interface IssueBoardProps {
  records: readonly IssueRecord[];
  view: ViewMode;
  /** The server's time, so hydration renders the same relative dates. */
  now: Date;
}

interface Feedback {
  readonly type: "success" | "error";
  readonly message: string;
}

export function IssueBoard({ records, view, now }: IssueBoardProps) {
  const t = useTranslations("issuesExample");
  const selection = useSelection();
  const searchParams = useSearchParams();
  const simulateBulkFailure =
    parseDemoState(searchParams, "bulkDemoState") === "error";

  const [statusOverrides, setStatusOverrides] = useState<
    Readonly<Record<string, IssueStatus>>
  >({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  // The control that started the bulk action is disabled (and, on success,
  // often unmounted along with the whole selection toolbar) by the time this
  // fires, so move focus to the outcome instead of leaving it dropped.
  useEffect(() => {
    if (feedback) {
      feedbackRef.current?.focus();
    }
  }, [feedback]);

  const effectiveRecords = records.map((record) =>
    statusOverrides[record.id]
      ? { ...record, status: statusOverrides[record.id] }
      : record,
  );

  const visibleIds = records.map((record) => record.id);
  const allSelected =
    selection.selectedCount > 0 && selection.selectedCount >= visibleIds.length;
  const someSelected = selection.selectedCount > 0 && !allSelected;

  async function applyBulkStatus(status: IssueStatus) {
    if (pending) return;

    const ids = [...selection.selectedIds];
    if (ids.length === 0) return;

    setPending(true);
    setFeedback(null);
    try {
      const result = await bulkUpdateIssueStatus(
        ids,
        status,
        simulateBulkFailure,
      );
      setStatusOverrides((current) => {
        const next = { ...current };
        for (const id of result.updatedIds) next[id] = status;
        return next;
      });
      setFeedback({
        type: "success",
        message: t("board.bulkSuccess", { count: result.updatedIds.length }),
      });
      selection.removeMany(result.updatedIds);
    } catch (error) {
      const code =
        error instanceof BulkUpdateIssuesError ? error.code : "bulk_failed";
      setFeedback({
        type: "error",
        message: t(`board.errors.${code}`),
      });
    } finally {
      setPending(false);
    }
  }

  // Exports what is on screen, including any demo status change.
  function downloadSelected() {
    downloadJson(
      "issues.json",
      effectiveRecords.filter((record) => selection.isSelected(record.id)),
    );
  }

  return (
    <>
      {feedback ? (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "mb-3.5 flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-body-sm outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-success/30 bg-success/10 text-foreground",
          )}
        >
          {feedback.message}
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
      <SelectionToolbar
        selectedCount={selection.selectedCount}
        totalVisible={visibleIds.length}
        itemLabel={t("itemLabel")}
        onSelectAllVisible={() => selection.selectAll(visibleIds)}
        onClear={selection.clear}
        pending={pending}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={downloadSelected}
            >
              <DownloadIcon aria-hidden="true" />
              {t("board.downloadJson")}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="sm" disabled={pending}>
                    {t("board.changeStatus")}
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                {BULK_STATUS_VALUES.map((status) => (
                  <DropdownMenuItem
                    key={status}
                    onClick={() => applyBulkStatus(status)}
                  >
                    {t(`filters.status.${status}`)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="default"
              size="sm"
              disabled={pending}
              onClick={() => applyBulkStatus("closed")}
            >
              {t("board.closeIssues")}
            </Button>
          </>
        }
      />
      {selection.selectedCount > 0 ? (
        <p className="mb-3 flex items-start gap-1.5 text-caption text-muted-foreground">
          <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {t("board.demoNote")}
        </p>
      ) : null}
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
          {effectiveRecords.map((record) => (
            <IssueGridCard
              key={record.id}
              record={record}
              now={now}
              selected={selection.isSelected(record.id)}
              onToggle={() => selection.toggle(record.id)}
              disabled={pending}
            />
          ))}
        </ul>
      ) : (
        <>
          <IssueTable
            className="hidden md:block"
            records={effectiveRecords}
            now={now}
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
            disabled={pending}
          />
          {/* Below 768px the table becomes list rows: never scroll a table
              sideways on a phone. The bulk bar's "Select all" covers the
              header checkbox. */}
          <div className={`${LIST_CONTAINER_CLASS_NAME} md:hidden`}>
            <ul
              aria-label={t("results.listAriaLabel")}
              className="flex list-none flex-col"
            >
              {effectiveRecords.map((record) => (
                <IssueListRow
                  key={record.id}
                  record={record}
                  now={now}
                  selected={selection.isSelected(record.id)}
                  onToggle={() => selection.toggle(record.id)}
                  disabled={pending}
                />
              ))}
            </ul>
          </div>
        </>
      )}
    </>
  );
}
