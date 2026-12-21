/** How the film reaches Italian cinemas: TMDB type 3 or type 2. */
export type ReleaseType = "theatrical" | "limited";

export type Movie = {
  /** TMDB id, stable key for V2 "interested" storage. */
  readonly id: number;
  readonly title: string;
  readonly subtitle: string;
  readonly originalTitle: string;
  readonly posterPath: string | null;
  readonly backdropPath: string | null;
  /** TMDB popularity, global (not per country); higher wins the featured slot of a week. */
  readonly popularity: number;
  /** TMDB votes, global: few votes with a high popularity is a film popular in one country only. */
  readonly voteCount: number;
  /** Back in cinemas: the film first came out more than two years before this release. */
  readonly rerelease: boolean;
  readonly genres: readonly string[];
  readonly releaseDate: string;
  readonly releaseType: ReleaseType;
  readonly releaseNote: string;
  readonly overview: string;
};
