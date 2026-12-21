import { type Country, DEFAULT_COUNTRY } from "@/lib/country";
import type { Movie } from "@/lib/releases/movie";
import type { ReleaseWindow } from "@/lib/releases/window";
import { pickRelease } from "./release-date";
import { runtimeOf } from "./runtime";
import { buildDisplayTitles } from "./title";
import type { GenreNames, TmdbMovieDetails } from "./types";

export type UiLocale = "it" | "en" | "fr";

/** Films shorter than this are shorts and are not listed; unknown running times pass. */
const MIN_RUNTIME_MINUTES = 60;
// TMDB keywords that mark a short: they catch shorts whose running time TMDB does not know
// (runtime 0), such as one screened before a feature. By id, not by name: "based on short film"
// (268132) is a feature. Topic keywords such as "livestream" are not used: they tag features too.
const SHORT_FILM_KEYWORDS: ReadonlySet<number> = new Set([
  263548, // short film
  369103, // horror short
  377594, // elevated horror short
  386113, // psychological drama short film
  386244, // indie short film
  386616, // horror short film, (sic)
  386617, // horror short film
  386921, // experimental short film
]);

// Stage shows (stand-up, one-man shows) that TMDB files as films with a theatrical entry. Exact
// keywords by id: `community theater` or `national theatre` also tag real films, and concert
// films stay listed on purpose.
const STAGE_SHOW_KEYWORDS: ReadonlySet<number> = new Set([
  6656, // one-man show
  284103, // theatre
]);

// TV productions that TMDB lists with a theatrical entry.
const TV_MOVIE_GENRE = 10770;

// Two years, not one: a foreign film often reaches a country a year after its first release.
const RERELEASE_AFTER_YEARS = 2;

function isRerelease(firstRelease: string | undefined, date: string): boolean {
  if (!firstRelease) {
    return false;
  }

  const year = Number(firstRelease.slice(0, 4)) + RERELEASE_AFTER_YEARS;

  return `${year}${firstRelease.slice(4, 10)}` < date;
}

// TMDB image paths are one file name, "/abc123.jpg"; anything else must not reach an image URL.
const IMAGE_PATH = /^\/[\w.-]+$/;

export function imagePath(path: string | null | undefined): string | null {
  return path && IMAGE_PATH.test(path) ? path : null;
}

const overviewIn = (details: TmdbMovieDetails, lang: UiLocale): string =>
  details.translations.translations
    .find((t) => t.iso_639_1 === lang && t.data.overview?.trim())
    ?.data.overview?.trim() ?? "";

const overviewOrder = (locale: UiLocale): readonly UiLocale[] => [locale, "en", "it"];

/**
 * Whether TMDB describes a feature film: not a short by running time or keyword, not a stage
 * show, not a TV production. An unknown running time passes.
 */
export function isFeatureFilm(details: TmdbMovieDetails): boolean {
  const runtime = runtimeOf(details);
  // TV specials and web shows filed with a theatrical entry are bare pages: neither a genre nor
  // a production country. One of the two is enough to keep a film; only an empty list counts,
  // not a missing one.
  const bare = details.genres.length === 0 && details.production_countries?.length === 0;

  return !(
    bare ||
    details.genres.some((genre) => genre.id === TV_MOVIE_GENRE) ||
    (runtime !== null && runtime < MIN_RUNTIME_MINUTES) ||
    details.keywords?.keywords.some(
      (keyword) => SHORT_FILM_KEYWORDS.has(keyword.id) || STAGE_SHOW_KEYWORDS.has(keyword.id),
    )
  );
}

export function toMovie(
  details: TmdbMovieDetails,
  window: ReleaseWindow,
  locale: UiLocale,
  genreNames: GenreNames,
  country: Country = DEFAULT_COUNTRY,
): Movie | null {
  const release = pickRelease(details, window, country);

  if (!release || !isFeatureFilm(details)) {
    return null;
  }

  return {
    id: details.id,
    ...buildDisplayTitles(details, country),
    originalTitle: details.original_title,
    posterPath: imagePath(details.poster_path),
    backdropPath: imagePath(details.backdrop_path),
    popularity: details.popularity,
    voteCount: details.vote_count ?? 0,
    rerelease: isRerelease(details.release_date, release.date),
    genres: details.genres.flatMap((genre) => genreNames[genre.id] ?? []),
    releaseDate: release.date,
    releaseType: release.type,
    releaseNote: release.note,
    overview:
      overviewOrder(locale)
        .map((lang) => overviewIn(details, lang))
        .find(Boolean) ?? "",
  };
}
