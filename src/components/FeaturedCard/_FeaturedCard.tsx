import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Country } from "@/lib/country";
import { formatCardDate } from "@/lib/releases/card-date";
import { filmHref } from "@/lib/releases/film-href";
import type { Movie } from "@/lib/releases/movie";
import type { PeriodHref } from "@/lib/releases/period";
import "./_FeaturedCard.css";

const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";
const MAX_GENRES = 2;

export function FeaturedCard({
  movie,
  country,
  source,
}: {
  readonly movie: Movie;
  readonly country: Country;
  /** Period the card is listed in, when the visitor picked one. */
  readonly source?: PeriodHref;
}) {
  const t = useTranslations("Releases");
  const format = useFormatter();
  const genres = movie.genres.slice(0, MAX_GENRES).join(", ");

  return (
    <article data-part="featured-card">
      <Link href={filmHref(movie.id, country, movie.releaseDate, source)}>
        {movie.backdropPath && (
          <Image
            src={BACKDROP_BASE + movie.backdropPath}
            alt=""
            width={1280}
            height={720}
            sizes="(min-width: 72rem) 36rem, (min-width: 48rem) 60vw, 100vw"
            preload
            fetchPriority="high"
          />
        )}
        <div data-part="card-text">
          <p data-part="card-eyebrow">{t("featured")}</p>
          <h3>{movie.title}</h3>
          <p data-part="card-meta">
            <time dateTime={movie.releaseDate}>{formatCardDate(format, movie.releaseDate)}</time>
            {genres && ` · ${genres}`}
          </p>
        </div>
      </Link>
    </article>
  );
}
