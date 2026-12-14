import { useTranslations } from "next-intl";
import { WarningIcon } from "@/components/icons/list-icons";
import { SectionHeading } from "@/features/reference-ui/section-heading";

export function SelectionException() {
  const t = useTranslations("reference.architecture.selectionException");

  return (
    <section aria-labelledby="selection-exception-heading" className="mt-8">
      <SectionHeading
        id="selection-exception-heading"
        eyebrow={t("eyebrow")}
        title={t("heading")}
      />
      <div className="mt-4 flex gap-3 rounded-lg border border-border bg-card px-3.5 py-4">
        <WarningIcon className="mt-0.5 size-4 shrink-0 text-warning" />
        <div className="flex flex-col gap-1">
          <h3 className="text-record-title text-foreground">{t("title")}</h3>
          <p className="text-body-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
      </div>
    </section>
  );
}
