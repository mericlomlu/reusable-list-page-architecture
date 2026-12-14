import { useLocale, useTranslations } from "next-intl";
import { BranchIcon } from "@/components/icons/list-icons";
import { Tag } from "@/components/ui/tag";
import { DeploymentStatusBadge } from "@/features/deployments-example/deployment-status";
import { formatDeploymentRelativeTime } from "@/features/deployments-example/relative-time";
import type { DeploymentRecord } from "@/features/deployments-example/types";
import { formatFullDate } from "@/features/list-page/format-date";
import {
  LIST_ROW_CLASS_NAME,
  listRowStyle,
  RECORD_ROW_LAYOUT,
  ROW_CELL,
} from "@/features/list-page/results-view";

export function DeploymentListRow({ record }: { record: DeploymentRecord }) {
  const locale = useLocale();
  const t = useTranslations("deploymentsExample");

  return (
    <li className={LIST_ROW_CLASS_NAME} style={listRowStyle(RECORD_ROW_LAYOUT)}>
      <span className={ROW_CELL.leading}>
        <DeploymentStatusBadge status={record.status} compact />
      </span>
      <p
        className={`${ROW_CELL.title} truncate text-record-title text-foreground`}
      >
        {record.commitMessage}
      </p>
      <div className={ROW_CELL.meta}>
        <span className="font-mono text-meta">{record.id}</span>
        <span className="inline-flex min-w-0 items-center gap-1 font-mono text-meta">
          <BranchIcon className="size-3 shrink-0" />
          <span className="sr-only">{t("card.branchSrOnly")} </span>
          <span className="truncate">{record.branch}</span>
        </span>
        <Tag title={t(`filters.environment.${record.environment}`)}>
          <span className="sr-only">{t("card.environmentSrOnly")} </span>
          {record.environment}
        </Tag>
      </div>
      <div className={ROW_CELL.trailing}>
        {/* The leading glyph already names the status for screen readers. */}
        <span aria-hidden="true" className="hidden min-w-24 @xl:inline-flex">
          <DeploymentStatusBadge status={record.status} />
        </span>
        <time
          dateTime={record.deployedAt}
          title={formatFullDate(record.deployedAt, locale)}
          className="min-w-14 text-right font-mono text-meta whitespace-nowrap text-muted-foreground tabular-nums"
        >
          <span className="sr-only">{t("card.deployedSrOnly")} </span>
          {formatDeploymentRelativeTime(record.deployedAt, locale)}
        </time>
      </div>
    </li>
  );
}
