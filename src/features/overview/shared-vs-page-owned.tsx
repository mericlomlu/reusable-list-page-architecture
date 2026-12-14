import { useTranslations } from "next-intl";
import type { IconComponent } from "@/components/icons/icon";
import { ArchitectureIcon, PackagesIcon } from "@/components/icons/nav-icons";
import { SectionHeading } from "@/features/reference-ui/section-heading";
import { cn } from "@/lib/utils";

interface BoundaryPanelProps {
  heading: string;
  items: readonly string[];
  icon: IconComponent;
  iconClassName: string;
}

function BoundaryPanel({
  heading,
  items,
  icon: Icon,
  iconClassName,
}: BoundaryPanelProps) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 pt-4 pb-2">
      <h3 className="border-b border-border pb-3 text-section-title text-foreground">
        {heading}
      </h3>
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-center gap-2.5 py-2.5 text-body-sm text-foreground"
          >
            <Icon className={cn("size-3.5 shrink-0", iconClassName)} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SharedVsPageOwned() {
  const t = useTranslations("overview.sharedVsPageOwned");

  return (
    <section aria-labelledby="boundaries-heading" className="mt-14">
      <SectionHeading
        id="boundaries-heading"
        eyebrow={t("eyebrow")}
        title={t("heading")}
      />

      <div className="mt-4 grid grid-cols-1 items-start gap-3 lg:grid-cols-2 lg:items-stretch">
        <BoundaryPanel
          heading={t("sharedCoreHeading")}
          items={t.raw("sharedCoreItems") as readonly string[]}
          icon={ArchitectureIcon}
          iconClassName="text-primary-text"
        />
        <BoundaryPanel
          heading={t("pageOwnedHeading")}
          items={t.raw("pageOwnedItems") as readonly string[]}
          icon={PackagesIcon}
          iconClassName="text-muted-foreground"
        />
      </div>
    </section>
  );
}
