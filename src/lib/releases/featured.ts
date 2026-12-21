import type { Movie } from "./movie";

/** Under this many TMDB votes a high popularity comes from one country, not from the film. */
const MIN_VOTES = 20;

/**
 * Film to show large at the top of a week: the most popular theatrical release that has a
 * backdrop. Popularity is global, so two kinds of film are passed over: re-releases, popular for
 * their first run, and films already out with few votes, popular in their home country only. A
 * film not out yet has no votes to count. When nothing else is left, they are picked after all.
 * Ties keep input order (date, then title).
 */
export function pickFeatured(movies: readonly Movie[], today: string): Movie | null {
  const candidates = movies.filter(
    (movie) => movie.releaseType === "theatrical" && movie.backdropPath,
  );
  const known = candidates.filter(
    (movie) => !movie.rerelease && (movie.releaseDate > today || movie.voteCount >= MIN_VOTES),
  );
  let best: Movie | null = null;

  for (const movie of known.length > 0 ? known : candidates) {
    if (!best || movie.popularity > best.popularity) {
      best = movie;
    }
  }

  return best;
}
