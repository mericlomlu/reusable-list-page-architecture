import { useTranslations } from "next-intl";
import type { IconComponent } from "@/components/icons/icon";
import {
  FilterIcon,
  LinkIcon,
  ListViewIcon,
} from "@/components/icons/list-icons";
import { ArchitectureIcon } from "@/components/icons/nav-icons";
import {
  OWNERSHIP_BORDER_CLASS,
  type Ownership,
} from "@/features/architecture-reference/ownership";
import { SectionHeading } from "@/features/reference-ui/section-heading";
import { cn } from "@/lib/utils";

interface FlowStep {
  readonly key: "url" | "parser" | "queryService" | "results";
  readonly ownership: Ownership;
  readonly icon: IconComponent;
  /** Raw code: the entry point for this step. Never translated. */
  readonly code: string;
  /** Raw sample of what this step holds for the sample URL. */
  readonly sample?: string;
}

const STEPS: readonly FlowStep[] = [
  {
    key: "url",
    ownership: "shared",
    icon: LinkIcon,
    code: "searchParams",
    sample: "?status=open&sort=updated",
  },
  {
    key: "parser",
    ownership: "shared",
    icon: FilterIcon,
    code: "parseListQuery(config)",
    sample: '{ status: ["open"], sort: "updated", page: 1 }',
  },
  {
    key: "queryService",
    ownership: "page",
    icon: ArchitectureIcon,
    code: "queryIssues(query)",
    sample: "filter → sort → paginate",
  },
  {
    key: "results",
    ownership: "shared",
    icon: ListViewIcon,
    code: "<ListPageShell>",
  },
];

export function OwnershipLegend() {
  const t = useTranslations("reference.architecture.ownership");

  return (
    <ul
      aria-label={t("legendLabel")}
      className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-foreground"
    >
      {(["shared", "page"] as const).map((ownership) => (
        <li key={ownership} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              "h-2.5 w-3.5 rounded-xs border bg-card",
              OWNERSHIP_BORDER_CLASS[ownership],
            )}
          />
          {t(ownership)}
        </li>
      ))}
    </ul>
  );
}

/** Arrow between two nodes: down when stacked, right from `lg`. */
function FlowArrow() {
  return (
    <span
      aria-hidden="true"
      className="flex items-center justify-center text-muted-foreground max-lg:h-6 max-lg:flex-col lg:w-7"
    >
      <span className="bg-input max-lg:h-full max-lg:w-px lg:h-px lg:w-full" />
      <span className="size-1.5 shrink-0 rotate-45 border-input max-lg:-mt-1 max-lg:border-r max-lg:border-b lg:-ml-1 lg:border-t lg:border-r" />
    </span>
  );
}

export function PrimaryFlowDiagram() {
  const t = useTranslations("reference.architecture.primaryFlow");
  const tOwnership = useTranslations("reference.architecture.ownership");

  return (
    <section aria-labelledby="primary-flow-heading" className="mt-6">
      <SectionHeading
        id="primary-flow-heading"
        eyebrow={t("eyebrow")}
        title={t("heading")}
      />
      <div className="mt-3">
        <OwnershipLegend />
      </div>

      <ol className="mt-3 flex flex-col lg:flex-row lg:items-stretch">
        {STEPS.map(({ key, ownership, icon: Icon, code, sample }, index) => (
          <li key={key} className="flex flex-col lg:flex-1 lg:flex-row">
            {index > 0 ? <FlowArrow /> : null}
            <div
              className={cn(
                "flex min-w-0 flex-1 flex-col gap-2 rounded-lg border bg-card px-3.5 pt-3 pb-4",
                OWNERSHIP_BORDER_CLASS[ownership],
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] leading-4 text-muted-foreground">
                  {String(index + 1).padStart(2, "0")} / {tOwnership(ownership)}
                </p>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
              </div>
              <h3 className="text-section-title text-foreground">
                {t(`nodes.${key}.title`)}
              </h3>
              <code className="font-mono text-meta text-primary-text [overflow-wrap:anywhere]">
                {code}
              </code>
              <p className="rounded-md bg-muted px-2 py-1.5 font-mono text-meta text-foreground [overflow-wrap:anywhere]">
                {sample ?? t("resultsSample", { shown: 8, total: 11, page: 1 })}
              </p>
              <p className="text-caption text-muted-foreground">
                {t(`nodes.${key}.description`)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
