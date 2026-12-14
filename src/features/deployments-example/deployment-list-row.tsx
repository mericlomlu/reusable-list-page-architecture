import { useLocale, useTranslations } from "next-intl";
import { DEPLOYMENT_LIST_ROW_LAYOUT } from "@/features/deployments-example/config";
import { DeploymentStatusBadge } from "@/features/deployments-example/deployment-status";
import { formatDeploymentRelativeTime } from "@/features/deployments-example/relative-time";
import type { DeploymentRecord } from "@/features/deployments-example/types";
import {
  LIST_ROW_CLASS_NAME,
  listRowStyle,
} from "@/features/list-page/results-view";

export function DeploymentListRow({ record }: { record: DeploymentRecord }) {
  const locale = useLocale();
  const t = useTranslations("deploymentsExample");
  return (
    <li
      className={LIST_ROW_CLASS_NAME}
      style={listRowStyle(DEPLOYMENT_LIST_ROW_LAYOUT)}
    >
      <p className="truncate font-mono text-meta text-muted-foreground [grid-area:branch]">
        <span className="sr-only">{t("card.branchSrOnly")} </span>
        {record.branch}
      </p>
      <p className="line-clamp-2 text-body text-foreground [grid-area:message] @3xl:line-clamp-1">
        {record.commitMessage}
      </p>
      <p className="text-body-sm text-muted-foreground [grid-area:environment]">
        <span className="sr-only">{t("card.environmentSrOnly")} </span>
        {t(`filters.environment.${record.environment}`)}
      </p>
      <span className="[grid-area:status]">
        <DeploymentStatusBadge status={record.status} />
      </span>
      <p className="font-mono text-meta text-muted-foreground [grid-area:deployed]">
        <span className="sr-only">{t("card.deployedSrOnly")} </span>
        {formatDeploymentRelativeTime(record.deployedAt, locale)}
      </p>
    </li>
  );
}
