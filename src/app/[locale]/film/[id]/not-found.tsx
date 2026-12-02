import { useTranslations } from "next-intl";
import { ServicePage } from "@/components/ServicePage";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";

/** Film 404 for an id TMDB does not know; it streams with a 200 and `noindex` (see the page). */
export default function FilmNotFound() {
  const t = useTranslations("NotFound");

  return (
    <>
      {/* A 404 keeps the layout's metadata, so the page names itself; React hoists it to <head>. */}
      <title>{t("filmDocumentTitle")}</title>
      <SiteHeader />
      <ServicePage
        code="404"
        eyebrow={t("filmEyebrow")}
        title={t("filmTitle")}
        text={t("filmText")}
        primary={<Link href="/">{t("home")}</Link>}
        secondary={
          <a href="https://www.themoviedb.org/search" target="_blank" rel="noopener noreferrer">
            {t("searchTmdb")}
          </a>
        }
      />
    </>
  );
}
