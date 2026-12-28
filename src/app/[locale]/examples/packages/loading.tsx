import { useTranslations } from "next-intl";
import { ListPageLoading } from "@/features/list-page/list-page-loading";
import { PACKAGE_LIST_ROW_LAYOUT } from "@/features/packages-example/config";

export default function PackagesLoading() {
  const tMeta = useTranslations("metadata.packagesPage");
  const t = useTranslations("packagesExample");

  return (
    <ListPageLoading
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      label={t("loadingLabel")}
      skeleton={{ layout: PACKAGE_LIST_ROW_LAYOUT }}
    />
  );
}
