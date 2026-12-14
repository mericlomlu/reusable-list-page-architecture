import { useTranslations } from "next-intl";
import { GridCard } from "@/features/list-page/grid-card";
import { PackageStatusDot } from "@/features/packages-example/package-status-dot";
import { PackageVersion } from "@/features/packages-example/package-version";
import type { PackageRecord } from "@/features/packages-example/types";

export function PackageGridCard({ record }: { record: PackageRecord }) {
  const t = useTranslations("packagesExample.card");

  return (
    <GridCard
      eyebrow={
        <span title={t(`dependencyType.${record.dependencyType}`)}>
          {record.dependencyType}
        </span>
      }
      status={<PackageStatusDot status={record.updateStatus} compact />}
      title={record.name}
      monoTitle
      description={record.description}
      footer={<PackageVersion record={record} />}
    />
  );
}
