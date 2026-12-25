import { useTranslations } from "next-intl";
import { ListPageShell } from "@/features/list-page/list-page-shell";
import { ListSkeleton } from "@/features/list-page/list-states";
import { RECORD_ROW_LAYOUT } from "@/features/list-page/results-view";

export default function ComponentsLoading() {
  const tMeta = useTranslations("metadata.componentsPage");
  const t = useTranslations("componentsExample");

  return (
    <ListPageShell
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      toolbar={
        <div
          aria-hidden="true"
          className="h-9 w-full rounded-md bg-muted motion-safe:animate-pulse"
        />
      }
    >
      <ListSkeleton layout={RECORD_ROW_LAYOUT} label={t("loadingLabel")} />
    </ListPageShell>
  );
}
