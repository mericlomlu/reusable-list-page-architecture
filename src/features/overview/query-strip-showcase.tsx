import { useTranslations } from "next-intl";
import { SampleQueryStrip } from "@/features/list-page/query-strip";

const SAMPLE_URL =
  "/examples/issues?status=open&priority=high&label=bug&sort=updated&view=grid";

const PARAMETER_KEYS = ["status", "priority", "label", "sort", "view"] as const;

/** The live Query Strip on a sample URL, with a key to each parameter. */
export function QueryStripShowcase() {
  const t = useTranslations("overview.queryKey");

  return (
    <section aria-label={t("ariaLabel")} className="mt-10">
      <SampleQueryStrip href={SAMPLE_URL} highlightKeys={["priority"]} />

      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
        {PARAMETER_KEYS.map((key) => (
          <div key={key} className="border-l border-border px-3 py-1.5">
            <dt className="font-mono text-meta text-primary-text">{key}</dt>
            <dd className="mt-0.5 text-caption text-muted-foreground">
              {t(`items.${key}`)}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-caption text-muted-foreground">{t("caption")}</p>
    </section>
  );
}
