import { useTranslations } from "next-intl";
import { ServicePage } from "@/components/ServicePage";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");

  return (
    <>
      {/* A 404 keeps the layout's metadata, so the page names itself; React hoists it to <head>. */}
      <title>{t("documentTitle")}</title>
      <SiteHeader />
      <ServicePage
        code="404"
        eyebrow={t("eyebrow")}
        title={t("title")}
        text={t("text")}
        primary={<Link href="/">{t("home")}</Link>}
      />
    </>
  );
}
