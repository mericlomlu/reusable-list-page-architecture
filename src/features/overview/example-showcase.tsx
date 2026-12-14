import { useTranslations } from "next-intl";
import type { IconComponent } from "@/components/icons/icon";
import {
  ComponentsIcon,
  DeploymentsIcon,
  IssuesIcon,
  PackagesIcon,
} from "@/components/icons/nav-icons";
import { Tag } from "@/components/ui/tag";
import { SectionHeading } from "@/features/reference-ui/section-heading";
import { Link } from "@/i18n/navigation";

interface Example {
  readonly key: "components" | "issues" | "deployments" | "packages";
  readonly icon: IconComponent;
  readonly path: string;
  readonly query: string;
}

/** Each card links to its example with a sample query already applied. */
const EXAMPLES: readonly Example[] = [
  {
    key: "components",
    icon: ComponentsIcon,
    path: "/examples/components",
    query: "?framework=react&framework=vue&view=grid",
  },
  {
    key: "issues",
    icon: IssuesIcon,
    path: "/examples/issues",
    query: "?status=open&priority=high",
  },
  {
    key: "deployments",
    icon: DeploymentsIcon,
    path: "/examples/deployments",
    query: "?environment=production&dateRange=7d",
  },
  {
    key: "packages",
    icon: PackagesIcon,
    path: "/examples/packages",
    query: "?updateStatus=outdated&sort=name",
  },
];

interface ExampleCopy {
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
}

export function ExampleShowcase() {
  const t = useTranslations("overview.exampleShowcase");

  return (
    <section aria-labelledby="examples-heading" className="mt-14">
      <SectionHeading
        id="examples-heading"
        eyebrow={t("eyebrow")}
        title={t("heading")}
        description={t("description")}
      />

      <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {EXAMPLES.map(({ key, icon: Icon, path, query }, index) => {
          const copy = t.raw(`items.${key}`) as ExampleCopy;
          const number = String(index + 1).padStart(2, "0");
          return (
            <li
              key={key}
              // The title link stretches over the card; the card shows its
              // hover and focus so the whole surface reads as one target.
              className="relative flex flex-col gap-2 rounded-lg border border-border bg-card px-4 pt-3 pb-4 transition-colors duration-80 ease-in-out has-[a:hover]:border-input has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] leading-4 text-muted-foreground">
                  {t("cardEyebrow", { number })}
                </p>
                <Icon className="size-4 text-muted-foreground" />
              </div>
              <h3 className="text-section-title text-foreground">
                <Link
                  href={`${path}${query}`}
                  className="outline-none after:absolute after:inset-0 after:rounded-lg"
                >
                  {copy.title}
                </Link>
              </h3>
              <p className="text-body-sm text-muted-foreground">
                {copy.description}
              </p>
              <ul
                aria-label={t("capabilitiesAriaLabel")}
                className="mt-1 flex flex-wrap gap-1.5"
              >
                {copy.tags.map((tag) => (
                  <li key={tag}>
                    <Tag>{tag}</Tag>
                  </li>
                ))}
              </ul>
              <p className="mt-auto truncate rounded-md bg-muted px-2 py-1.5 font-mono text-meta">
                <span className="sr-only">{t("sampleUrlLabel")} </span>
                <span className="text-muted-foreground">{path}</span>
                <span className="text-primary-text">{query}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
