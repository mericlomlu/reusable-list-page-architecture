import { useTranslations } from "next-intl";
import { OWNERSHIP_BORDER_CLASS } from "@/features/architecture-reference/ownership";
import { SectionHeading } from "@/features/reference-ui/section-heading";
import { cn } from "@/lib/utils";

interface ParityNodeProps {
  kind: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}

function ParityNode({ kind, title, children, className }: ParityNodeProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-lg border bg-card px-3.5 pt-3 pb-3.5",
        className,
      )}
    >
      <p className="font-mono text-[11px] leading-4 text-muted-foreground">
        {kind}
      </p>
      <h3 className="text-record-title text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function DownArrow({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-6 flex-col items-center lg:hidden", className)}
    >
      <span className="h-full w-px bg-input" />
      <span className="-mt-1 size-1.5 rotate-45 border-r border-b border-input" />
    </span>
  );
}

/**
 * Two entry points, one page-owned service. Stacked page → service → API on
 * small screens; callers on the left and the service on the right from `lg`.
 */
export function ApiParityDiagram() {
  const t = useTranslations("reference.architecture.apiParity");

  return (
    <section aria-labelledby="api-parity-heading" className="mt-8">
      <SectionHeading
        id="api-parity-heading"
        eyebrow={t("eyebrow")}
        title={t("heading")}
        description={t("description")}
      />

      <div className="mt-4 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] lg:grid-rows-2 lg:gap-y-3">
        <ParityNode
          kind={t("page.kind")}
          title={t("page.title")}
          className="order-1 border-border lg:col-start-1 lg:row-start-1"
        >
          <code className="font-mono text-meta text-primary-text [overflow-wrap:anywhere]">
            GET /examples/issues?status=open
          </code>
        </ParityNode>
        <DownArrow className="order-2" />
        <span
          aria-hidden="true"
          className="hidden items-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex"
        >
          <span className="h-px flex-1 bg-input" />
          <span className="-ml-1 size-1.5 rotate-45 border-t border-r border-input" />
        </span>
        <ParityNode
          kind={t("service.kind")}
          title="queryIssues(query)"
          className={cn(
            "order-3 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:self-center",
            OWNERSHIP_BORDER_CLASS.page,
          )}
        >
          <p className="text-caption text-muted-foreground">
            {t("service.description")}
          </p>
        </ParityNode>
        <DownArrow className="order-4" />
        <ParityNode
          kind={t("api.kind")}
          title={t("api.title")}
          className="order-5 border-border lg:col-start-1 lg:row-start-2"
        >
          <code className="font-mono text-meta text-primary-text [overflow-wrap:anywhere]">
            GET /api/issues?status=open
          </code>
        </ParityNode>
      </div>
    </section>
  );
}
