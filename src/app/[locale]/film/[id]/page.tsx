import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { CountryPicker } from "@/components/CountryPicker";
import { FilmDetail } from "@/components/FilmDetail";
import { Loader } from "@/components/Loader";
import { SiteHeader } from "@/components/SiteHeader";
import { routing } from "@/i18n/routing";
import {
  type Country,
  countryQuery,
  defaultCountry,
  parseCountry,
  visitorCountry,
} from "@/lib/country";
import { parsePeriod, periodHref } from "@/lib/releases/period";
import { todayInRome } from "@/lib/releases/window";
import { pageMetadata } from "@/lib/seo";
import { getMovieDetails } from "@/lib/tmdb/cached";
import { parseFilmId } from "@/lib/tmdb/film-id";
import type { MovieDetails } from "@/lib/tmdb/movie-details";
import type { UiLocale } from "@/lib/tmdb/to-movie";

/**
 * Film pages wait for their id, so they cannot navigate instantly; this only turns off that
 * validation. The prerendered shell still goes first with a 200, so a missing film cannot answer
 * 404 from here: the proxy answers a malformed id with the site 404 before rendering starts.
 */
export const instant = false;

const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";

type Params = PageProps<"/[locale]/film/[id]">["params"];
type SearchParams = PageProps<"/[locale]/film/[id]">["searchParams"];

const first = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

async function loadFilm(params: Params, searchParams: SearchParams) {
  const { locale, id } = await params;
  const movieId = parseFilmId(id);

  if (!hasLocale(routing.locales, locale) || movieId === null) {
    return null;
  }

  const query = await searchParams;
  const country =
    parseCountry(first(query.country)) ?? defaultCountry(locale, visitorCountry(await headers()));

  return {
    locale,
    country,
    film: await getMovieDetails(movieId, locale, country),
    // Written by the card the visitor came from (`filmHref`); checked where they are used.
    from: { date: first(query.date), period: first(query.period), weeks: first(query.weeks) },
  };
}

type Origin = {
  readonly date: string | undefined;
  readonly period: string | undefined;
  readonly weeks: string | undefined;
};

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { locale } = await params;
  const loaded = await loadFilm(params, searchParams);

  const uiLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;

  if (loaded?.film) {
    const { film, country } = loaded;
    const site = await getTranslations({ locale: uiLocale, namespace: "Metadata" });

    return pageMetadata({
      locale: loaded.locale,
      path: `/film/${film.id}`,
      query: countryQuery(country),
      title: `${film.title} | Cineagenda`,
      description: film.overview || site("description"),
      image: film.backdropPath
        ? { url: `${BACKDROP_BASE}${film.backdropPath}`, width: 1280, height: 720 }
        : undefined,
      index: false,
    });
  }

  const t = await getTranslations({ locale: uiLocale, namespace: "NotFound" });

  return { title: t("filmDocumentTitle") };
}

async function Film({
  film,
  country,
  from,
}: {
  readonly film: MovieDetails;
  readonly country: Country;
  readonly from: Origin;
}) {
  // The clock is request data: without this Next flags `new Date()` as unstable at prerender.
  await connection();
  const today = todayInRome(new Date());
  const range = from.period ? parsePeriod(from.period, from.weeks ?? null, today) : null;

  return (
    <FilmDetail
      film={film}
      today={today}
      country={country}
      date={from.date}
      source={range ? periodHref(range) : undefined}
    />
  );
}

/**
 * Film detail page. An id TMDB does not know streams the film 404 page with a 200 and `noindex`:
 * the shell has gone by the time the film is loaded.
 */
export default async function FilmPage({ params, searchParams }: PageProps<"/[locale]/film/[id]">) {
  const loaded = await loadFilm(params, searchParams);

  if (!loaded?.film) {
    notFound();
  }

  setRequestLocale(loaded.locale as UiLocale);

  return (
    <>
      <SiteHeader
        country={
          // The film may not be out in the other country, so switching goes to that country's list.
          <CountryPicker country={loaded.country} pathname="/" />
        }
      />
      <Suspense
        fallback={
          <main aria-busy="true">
            <Loader />
          </main>
        }
      >
        <Film film={loaded.film} country={loaded.country} from={loaded.from} />
      </Suspense>
    </>
  );
}
