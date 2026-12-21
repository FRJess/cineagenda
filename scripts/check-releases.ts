import { COUNTRIES, type Country, titleLanguage } from "@/lib/country";
import { fetchOriginalTitle, fetchReferences } from "@/lib/reference/fetch-reference";
import { type ListedFilm, type ReferenceFilm, sameTitle } from "@/lib/reference/match";
import {
  type ListedDates,
  mergeSources,
  type SourceDate,
  type UnlistedDates,
} from "@/lib/reference/merge";
import { type CountryReport, type MissingDate, renderReport } from "@/lib/reference/report";
import { hasEarlierRun, isRecent, type Resolution, resolveMissing } from "@/lib/reference/resolve";
import { addDays, MAX_WEEKS, mondayOf, sundayOf, todayInRome } from "@/lib/releases/window";
import { tmdbGet } from "@/lib/tmdb/client";
import { fetchReleaseDetails } from "@/lib/tmdb/releases";
import { toMovie } from "@/lib/tmdb/to-movie";
import type { TmdbMovieDetails, TmdbSearchPage } from "@/lib/tmdb/types";

type Listed = {
  readonly films: readonly ListedFilm[];
  readonly details: ReadonlyMap<number, TmdbMovieDetails>;
};

/** What the site lists for a country in the weeks, from today on, built by the site's own rules. */
async function listReleases(
  country: Country,
  weeks: readonly string[],
  today: string,
): Promise<Listed> {
  const films = new Map<number, ListedFilm>();
  const details = new Map<number, TmdbMovieDetails>();

  for (const week of weeks) {
    const window = { from: week, to: sundayOf(week) };

    for (const film of await fetchReleaseDetails(window, country)) {
      const movie = toMovie(film, window, "en", {}, country);

      if (!movie || movie.releaseDate < today || films.has(movie.id)) {
        continue;
      }

      films.set(movie.id, {
        id: movie.id,
        titles: [movie.title, movie.subtitle, movie.originalTitle].filter(Boolean),
        date: movie.releaseDate,
      });
      details.set(movie.id, film);
    }
  }

  return { films: [...films.values()], details };
}

const TRAILING_PARENTHESES = /\s*\([^)]*\)\s*$/;
const MAX_CANDIDATES = 3;

/** Recent TMDB films that carry a title, as the search ranks them. */
async function findCandidates(
  title: string,
  country: Country,
  referenceDate: string,
): Promise<readonly TmdbMovieDetails[]> {
  const page = await tmdbGet<TmdbSearchPage>("/search/movie", {
    query: title.replace(TRAILING_PARENTHESES, "") || title,
    language: titleLanguage(country),
  });
  const ids = page.results
    .filter(
      (result) =>
        isRecent(result.release_date, referenceDate) &&
        [result.title, result.original_title].some((found) => sameTitle(found, title)),
    )
    .slice(0, MAX_CANDIDATES)
    .map((result) => result.id);

  return Promise.all(
    ids.map((id) =>
      tmdbGet<TmdbMovieDetails>(`/movie/${id}`, {
        append_to_response: "release_dates,translations,keywords",
      }),
    ),
  );
}

/**
 * Looks a release up by its title, then by the original title each site that lists it gives.
 * The title search runs once per film, however many sites list it.
 */
async function resolve(
  reference: ReferenceFilm,
  dates: readonly SourceDate[],
  films: readonly ListedFilm[],
  country: Country,
): Promise<Resolution> {
  const byTitle = resolveMissing(
    reference,
    await findCandidates(reference.title, country, reference.date),
    films,
    country,
  );

  if (byTitle.kind !== "notFound") {
    return byTitle;
  }

  for (const { source, film } of dates) {
    const original = await fetchOriginalTitle(country, source, film);
    const byOriginal =
      original &&
      resolveMissing(
        reference,
        await findCandidates(original, country, reference.date),
        films,
        country,
      );

    if (byOriginal && byOriginal.kind !== "notFound") {
      return byOriginal;
    }
  }

  return byTitle;
}

/** One resolution per date the sites give: one when they agree, as they mostly do. */
async function resolveGroup(
  group: UnlistedDates,
  films: readonly ListedFilm[],
  country: Country,
): Promise<readonly Resolution[]> {
  const resolutions: Resolution[] = [];

  for (const date of new Set(group.dates.map(({ film }) => film.date))) {
    const reference = group.dates.find(({ film }) => film.date === date)!.film;

    resolutions.push(await resolve(reference, group.dates, films, country));
  }

  return resolutions;
}

// A site is added once to a film: it may reach it by a pairing and by a TMDB search.
function addDates(known: readonly SourceDate[], more: readonly SourceDate[]): SourceDate[] {
  return [...known, ...more.filter(({ source }) => !known.some((date) => date.source === source))];
}

async function checkCountry(
  country: Country,
  weeks: readonly string[],
  today: string,
  to: string,
): Promise<CountryReport> {
  const { films, details } = await listReleases(country, weeks, today);
  const results = await fetchReferences(country, weeks, today);
  const { listed, unlisted } = mergeSources(
    films,
    results
      .filter((result) => result.error === null)
      .map(({ source, films: all }) => ({
        source,
        films: all.filter((film) => film.date >= today && film.date <= to),
      })),
  );
  const differentDate = new Map<number, ListedDates>();
  const missingDate = new Map<number, MissingDate>();
  let leftOut = 0;

  for (const entry of listed) {
    const other = entry.dates
      .map(({ film }) => film.date)
      .filter((date) => date !== entry.ours.date)
      .sort()[0];

    if (other === undefined) {
      continue;
    }

    // A film we list on a re-release date that a site dates otherwise: nothing to fix.
    const film = details.get(entry.ours.id);
    const date = entry.ours.date < other ? entry.ours.date : other;

    if (film && hasEarlierRun(film, country, date)) {
      leftOut++;
    } else {
      differentDate.set(entry.ours.id, entry);
    }
  }

  for (const group of unlisted) {
    const resolutions = await resolveGroup(group, films, country);
    const different = resolutions.find((resolution) => resolution.kind === "differentDate");
    const noDate = resolutions.find((resolution) => resolution.kind === "noDate");

    if (different) {
      const known = differentDate.get(different.ours.id)?.dates ?? [];

      differentDate.set(different.ours.id, {
        ours: different.ours,
        dates: addDates(known, group.dates),
      });
    } else if (noDate) {
      const known = missingDate.get(noDate.id)?.dates ?? [];

      missingDate.set(noDate.id, {
        id: noDate.id,
        title: noDate.title,
        dates: addDates(known, group.dates),
      });
    } else if (resolutions.some((resolution) => resolution.kind !== "sameDate")) {
      leftOut++;
    }
  }

  return {
    country,
    references: results.map((result) => result.source),
    errors: results.flatMap(({ source, error }) =>
      error === null ? [] : [{ source, message: error }],
    ),
    differentDate: [...differentDate.values()],
    missingDate: [...missingDate.values()],
    leftOut,
  };
}

async function main(): Promise<void> {
  const today = todayInRome(new Date());
  const weeks = Array.from({ length: MAX_WEEKS }, (_, index) =>
    addDays(mondayOf(today), index * 7),
  );
  const to = sundayOf(weeks[weeks.length - 1]);
  const reports: CountryReport[] = [];

  for (const country of COUNTRIES) {
    reports.push(await checkCountry(country, weeks, today, to));
  }

  console.log(renderReport(reports, today, to));
}

// No top-level await: without "type": "module" the script runs as CommonJS.
main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
