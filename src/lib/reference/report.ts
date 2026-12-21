import type { Country } from "@/lib/country";
import { sameTitle } from "./match";
import { type ListedDates, type SourceDate, sourcesAgree } from "./merge";

/** A film on TMDB with no cinema date for the country, with the sites that list a release. */
export type MissingDate = {
  readonly id: number;
  readonly title: string;
  readonly dates: readonly SourceDate[];
};

export type CountryReport = {
  readonly country: Country;
  /** Names of the country's reference sites, read or not. */
  readonly references: readonly string[];
  /** The sites that could not be read, and why. */
  readonly errors: readonly { readonly source: string; readonly message: string }[];
  /** Films we list on a date at least one site gives otherwise. */
  readonly differentDate: readonly ListedDates[];
  readonly missingDate: readonly MissingDate[];
  /**
   * Films of the reference sites with nothing to fix, each counted once: shorts, stage shows,
   * re-releases and later runs of films already out, films TMDB does not have.
   */
  readonly leftOut: number;
};

const escape = (text: string): string => text.replaceAll(/[[\]]/g, "\\$&");
const editUrl = (id: number): string =>
  `https://www.themoviedb.org/movie/${id}/edit?active_nav_item=release_information`;
const link = (title: string, id: number): string => `[${escape(title)}](${editUrl(id)})`;
const byDate = <T>(items: readonly T[], date: (item: T) => string): readonly T[] =>
  [...items].sort((a, b) => date(a).localeCompare(date(b)));

function list(heading: string, lines: readonly string[]): readonly string[] {
  return lines.length ? [`### ${heading} (${lines.length})`, "", ...lines, ""] : [];
}

const names = (sources: readonly string[]): string => sources.join(" and ");
const siteDates = (dates: readonly SourceDate[]): string =>
  dates.map(({ source, film }) => `${source} ${film.date}`).join(", ");
const earliest = (dates: readonly SourceDate[]): string =>
  dates.map(({ film }) => film.date).sort()[0];

function differentDateLines(films: readonly ListedDates[]): readonly string[] {
  return byDate(films, (film) => film.ours.date).map(
    ({ ours, dates }) =>
      `- ${link(ours.titles[0], ours.id)}: TMDB ${ours.date}, ${siteDates(dates)}`,
  );
}

function section(report: CountryReport): readonly string[] {
  const { country, references } = report;
  // With one site the report reads as it did before a country could have two.
  const single = references.length === 1;
  const read = references.filter((name) => !report.errors.some(({ source }) => source === name));
  const body = [
    ...report.errors.flatMap(({ source, message }) => [
      `${source} could not be read: ${message}. ${read.length ? `Compared with ${names(read)} only.` : "No comparison."}`,
      "",
    ]),
    ...(single
      ? list("Different date", differentDateLines(report.differentDate))
      : [
          ...list(
            "Different date, sources agree",
            differentDateLines(report.differentDate.filter(({ dates }) => sourcesAgree(dates))),
          ),
          ...list(
            "Different date, sources disagree",
            differentDateLines(report.differentDate.filter(({ dates }) => !sourcesAgree(dates))),
          ),
        ]),
    ...list(
      `On TMDB without a cinema date for ${country}`,
      byDate(report.missingDate, (film) => earliest(film.dates)).map(({ id, title, dates }) => {
        const reference = dates[0].film;
        // TMDB may know the film by another title; the reference one says which row this is.
        const film = `${sameTitle(title, reference.title) ? "" : `${escape(reference.title)}: `}${link(title, id)}`;

        if (!sourcesAgree(dates)) {
          return `- ${film}: ${siteDates(dates)}`;
        }

        return `- ${reference.date} ${film}${single ? "" : ` (${dates.map(({ source }) => source).join(", ")})`}`;
      }),
    ),
  ];

  if (body.length === 0) {
    return [];
  }

  return [
    `## ${country}`,
    "",
    ...body,
    ...(report.leftOut
      ? [
          `Left out: ${report.leftOut} on ${names(read)} with nothing to fix (shorts, stage shows, re-releases, films not on TMDB).`,
          "",
        ]
      : []),
  ];
}

/** Markdown report of every country with something to fix; empty when there is nothing. */
export function renderReport(reports: readonly CountryReport[], from: string, to: string): string {
  const sections = reports.flatMap(section);

  if (sections.length === 0) {
    return "";
  }

  return [
    `Cinema releases from ${from} to ${to}, compared with the reference sites of each country.`,
    "A difference is a hint, not a verdict: a reference can be wrong too. Fix on TMDB what is wrong there.",
    "",
    ...sections,
  ]
    .join("\n")
    .trimEnd();
}
