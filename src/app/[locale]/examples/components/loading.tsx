import { useTranslations } from "next-intl";
import { COMPONENT_LIST_ROW_LAYOUT } from "@/features/components-example/config";
import { ListPageLoading } from "@/features/list-page/list-page-loading";

export default function ComponentsLoading() {
  const tMeta = useTranslations("metadata.componentsPage");
  const t = useTranslations("componentsExample");

  return (
    <ListPageLoading
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      label={t("loadingLabel")}
      skeleton={{ layout: COMPONENT_LIST_ROW_LAYOUT }}
    />
  );
}
