import { useLocale, useTranslations } from "next-intl";
import { BranchIcon } from "@/components/icons/list-icons";
import { Tag } from "@/components/ui/tag";
import { DeploymentStatusBadge } from "@/features/deployments-example/deployment-status";
import { formatDeploymentRelativeTime } from "@/features/deployments-example/relative-time";
import type { DeploymentRecord } from "@/features/deployments-example/types";
import { GridCard } from "@/features/list-page/grid-card";
import { RecordTime } from "@/features/list-page/record-time";

export function DeploymentGridCard({ record }: { record: DeploymentRecord }) {
  const locale = useLocale();
  const t = useTranslations("deploymentsExample");

  return (
    <GridCard
      eyebrow={record.id}
      status={<DeploymentStatusBadge status={record.status} />}
      title={record.commitMessage}
      description={
        <span className="inline-flex max-w-full items-center gap-1 font-mono text-meta">
          <BranchIcon className="size-3 shrink-0" />
          <span className="sr-only">{t("card.branchSrOnly")} </span>
          <span className="truncate">{record.branch}</span>
        </span>
      }
      footer={
        <>
          <Tag title={t(`filters.environment.${record.environment}`)}>
            <span className="sr-only">{t("card.environmentSrOnly")} </span>
            {record.environment}
          </Tag>
          <RecordTime
            dateTime={record.deployedAt}
            label={t("card.deployedSrOnly")}
          >
            {formatDeploymentRelativeTime(record.deployedAt, locale)}
          </RecordTime>
        </>
      }
    />
  );
}
