import type { Movie } from "@/lib/releases/movie";

export function movie(overrides: Partial<Movie> = {}): Movie {
  return {
    id: 1,
    title: "Il canto della foresta",
    subtitle: "Le Chant des forêts",
    originalTitle: "Le Chant des forêts",
    posterPath: "/poster.jpg",
    backdropPath: "/backdrop.jpg",
    popularity: 10,
    voteCount: 100,
    rerelease: false,
    genres: ["Documentario"],
    releaseDate: "2026-11-05",
    releaseType: "theatrical",
    releaseNote: "",
    overview: "Un viaggio nella foresta.",
    ...overrides,
  };
}
