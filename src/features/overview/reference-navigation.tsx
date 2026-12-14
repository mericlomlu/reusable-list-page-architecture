import { useTranslations } from "next-intl";
import { ChevronRightIcon } from "@/components/icons/list-icons";
import {
  ArchitectureIcon,
  BuildingBlocksIcon,
  TemplatesIcon,
} from "@/components/icons/nav-icons";
import { SectionHeading } from "@/features/reference-ui/section-heading";
import { Link } from "@/i18n/navigation";

const REFERENCE_PAGES = [
  {
    key: "architecture",
    icon: ArchitectureIcon,
    href: "/reference/architecture",
  },
  {
    key: "buildingBlocks",
    icon: BuildingBlocksIcon,
    href: "/reference/building-blocks",
  },
  { key: "templates", icon: TemplatesIcon, href: "/reference/templates" },
] as const;

export function ReferenceNavigation() {
  const t = useTranslations("overview.referenceNavigation");

  return (
    <section aria-labelledby="reference-nav-heading" className="mt-14">
      <SectionHeading
        id="reference-nav-heading"
        eyebrow={t("eyebrow")}
        title={t("heading")}
      />

      <ul className="mt-4 overflow-hidden rounded-lg border border-border bg-card">
        {REFERENCE_PAGES.map(({ key, icon: Icon, href }) => (
          <li key={key} className="border-b border-border last:border-b-0">
            <Link
              href={href}
              className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 transition-colors duration-80 ease-in-out hover:bg-[color-mix(in_oklab,var(--muted)_55%,var(--card))] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              <Icon className="size-4 text-muted-foreground" />
              <span className="flex flex-col">
                <span className="text-record-title text-foreground">
                  {t(`items.${key}.title`)}
                </span>
                <span className="text-caption text-muted-foreground">
                  {t(`items.${key}.description`)}
                </span>
              </span>
              <ChevronRightIcon className="size-3.5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
