import { describe, expect, it } from "vitest";
import { details, rd, tr } from "@/test/tmdb-fixtures";
import { toMovie } from "./to-movie";

const window = { from: "2026-10-26", to: "2027-01-28" };
const genreNames = { 18: "Dramma", 35: "Commedia" };

describe("toMovie", () => {
  it("returns null without an Italian date in the window", () => {
    expect(toMovie(details({}, [rd(3, "1999-01-01")]), window, "it", genreNames)).toBeNull();
  });

  it("maps a film with its Italian date and display title", () => {
    const film = details(
      {
        id: 62,
        original_title: "2001: A Space Odyssey",
        translations: { translations: [tr("it", "IT", { title: "2001: Odissea nello spazio" })] },
      },
      [rd(2, "2026-11-16")],
    );

    expect(toMovie(film, window, "it", genreNames)).toMatchObject({
      id: 62,
      title: "2001: Odissea nello spazio",
      subtitle: "2001: A Space Odyssey",
      originalTitle: "2001: A Space Odyssey",
      releaseDate: "2026-11-16",
      posterPath: "/poster.jpg",
    });
  });

  it("uses the date and title of the chosen country", () => {
    const film = details({
      original_title: "2001: A Space Odyssey",
      release_dates: {
        results: [
          { iso_3166_1: "IT", release_dates: [rd(3, "2026-11-12")] },
          { iso_3166_1: "FR", release_dates: [rd(3, "2026-11-11")] },
        ],
      },
      translations: {
        translations: [
          tr("it", "IT", { title: "2001: Odissea nello spazio" }),
          tr("fr", "FR", { title: "2001, l'Odyssée de l'espace" }),
        ],
      },
    });

    expect(toMovie(film, window, "it", genreNames, "FR")).toMatchObject({
      title: "2001, l'Odyssée de l'espace",
      releaseDate: "2026-11-11",
    });
  });

  it("uses the French overview, then the English one, for the French UI", () => {
    const withFrench = details(
      {
        translations: {
          translations: [
            tr("it", "IT", { overview: "Trama" }),
            tr("en", "US", { overview: "Plot" }),
            tr("fr", "FR", { overview: "Synopsis" }),
          ],
        },
      },
      [rd(3, "2026-11-05")],
    );
    const withoutFrench = details(
      {
        translations: {
          translations: [
            tr("it", "IT", { overview: "Trama" }),
            tr("en", "US", { overview: "Plot" }),
          ],
        },
      },
      [rd(3, "2026-11-05")],
    );

    expect(toMovie(withFrench, window, "fr", genreNames)?.overview).toBe("Synopsis");
    expect(toMovie(withoutFrench, window, "fr", genreNames)?.overview).toBe("Plot");
  });

  it("maps genres in API order and skips unknown ids", () => {
    const film = details({ genres: [{ id: 35 }, { id: 999 }, { id: 18 }] }, [rd(3, "2026-11-05")]);

    expect(toMovie(film, window, "it", genreNames)?.genres).toEqual(["Commedia", "Dramma"]);
  });

  it("uses the overview of the UI locale", () => {
    const film = details(
      {
        translations: {
          translations: [
            tr("it", "IT", { overview: "Trama" }),
            tr("en", "US", { overview: "Plot" }),
          ],
        },
      },
      [rd(3, "2026-11-05")],
    );

    expect(toMovie(film, window, "en", genreNames)?.overview).toBe("Plot");
    expect(toMovie(film, window, "it", genreNames)?.overview).toBe("Trama");
  });

  it("falls back to the other locale's overview", () => {
    const film = details(
      { translations: { translations: [tr("en", "US", { overview: "Plot" })] } },
      [rd(3, "2026-11-05")],
    );

    expect(toMovie(film, window, "it", genreNames)?.overview).toBe("Plot");
  });

  it("returns an empty overview when none exists", () => {
    expect(toMovie(details({}, [rd(3, "2026-11-05")]), window, "it", genreNames)?.overview).toBe(
      "",
    );
  });

  it("marks a theatrical release", () => {
    const film = details({}, [rd(3, "2026-11-05")]);

    expect(toMovie(film, window, "it", genreNames)).toMatchObject({
      releaseType: "theatrical",
      releaseNote: "",
    });
  });

  it("marks a limited release and keeps its note", () => {
    const film = details({}, [rd(2, "2026-11-26", "Re-release")]);

    expect(toMovie(film, window, "it", genreNames)).toMatchObject({
      releaseType: "limited",
      releaseNote: "Re-release",
    });
  });

  it("drops short films: known running time under 60 minutes", () => {
    expect(
      toMovie(details({ runtime: 59 }, [rd(3, "2026-11-05")]), window, "it", genreNames),
    ).toBeNull();
    expect(
      toMovie(details({ runtime: 25 }, [rd(3, "2026-11-05")]), window, "it", genreNames),
    ).toBeNull();
  });

  it("drops a short whose running time is on a translation only", () => {
    // TMDB id 1826483, "Pesciolino & Superverme": runtime 0, 50 minutes on the Italian page.
    const short = details(
      { runtime: 0, translations: { translations: [tr("it", "IT", { runtime: 50 })] } },
      [rd(3, "2026-11-05")],
    );

    expect(toMovie(short, window, "it", genreNames)).toBeNull();
  });

  it("drops films TMDB tags as short films, even without a running time", () => {
    const short = details(
      { runtime: 0, keywords: { keywords: [{ id: 263548, name: "short film" }] } },
      [rd(3, "2026-11-26", "with Hexed")],
    );

    expect(toMovie(short, { from: "2026-11-23", to: "2026-11-29" }, "it", genreNames)).toBeNull();
  });

  it("drops films tagged with a short-film variant, but keeps features based on a short", () => {
    const tagged = (id: number, name: string) =>
      toMovie(
        details({ runtime: 0, keywords: { keywords: [{ id, name }] } }, [rd(3, "2026-11-05")]),
        window,
        "it",
        genreNames,
      );

    expect(tagged(386617, "horror short film")).toBeNull();
    expect(tagged(369103, "horror short")).toBeNull();
    expect(tagged(386244, "indie short film")).toBeNull();
    expect(tagged(386921, "experimental short film")).toBeNull();
    expect(tagged(268132, "based on short film")).not.toBeNull();
  });

  it("carries the TMDB votes, and none when TMDB sends no count", () => {
    const dates = [rd(3, "2026-11-12")];

    expect(toMovie(details({ vote_count: 42 }, dates), window, "it", genreNames)?.voteCount).toBe(
      42,
    );
    expect(toMovie(details({}, dates), window, "it", genreNames)?.voteCount).toBe(0);
  });

  it("marks a re-release: first out more than two years before this release", () => {
    const rerelease = (firstRelease: string | undefined) =>
      toMovie(details({ release_date: firstRelease }, [rd(3, "2026-11-12")]), window, "it", {})
        ?.rerelease;

    expect(rerelease("2001-05-18")).toBe(true);
    expect(rerelease("2024-11-11")).toBe(true);
    expect(rerelease("2024-11-12")).toBe(false);
    expect(rerelease("2025-09-22")).toBe(false);
    expect(rerelease("")).toBe(false);
    expect(rerelease(undefined)).toBe(false);
  });

  it("drops TV productions: the TV Movie genre", () => {
    const special = details({ genres: [{ id: 10770 }, { id: 35 }] }, [rd(3, "2026-11-12")]);

    expect(toMovie(special, window, "it", genreNames)).toBeNull();
  });

  it("drops bare pages with neither a genre nor a production country, keeps one of the two", () => {
    const page = (overrides: Parameters<typeof details>[0]) =>
      toMovie(details(overrides, [rd(3, "2026-11-12")]), window, "it", genreNames);

    expect(page({ genres: [], production_countries: [] })).toBeNull();
    expect(page({ genres: [{ id: 99 }], production_countries: [] })).not.toBeNull();
    expect(
      page({ genres: [], production_countries: [{ iso_3166_1: "IT", name: "Italy" }] }),
    ).not.toBeNull();
  });

  it("drops stage shows TMDB lists as films, but keeps concert films and films about theater", () => {
    // Bancàl (IT) and Damien Gillard - Rude (FR): theatrical entries of 90 minutes.
    const tagged = (id: number, name: string) =>
      toMovie(
        details({ runtime: 90, keywords: { keywords: [{ id, name }] } }, [rd(3, "2026-11-05")]),
        window,
        "it",
        genreNames,
      );

    expect(tagged(6656, "one-man show")).toBeNull();
    expect(tagged(284103, "theatre")).toBeNull();
    expect(tagged(156205, "concert film")).not.toBeNull();
    expect(tagged(240862, "community theater")).not.toBeNull();
    expect(tagged(319259, "national theatre")).not.toBeNull();
  });

  it("keeps films of 60 minutes or more", () => {
    expect(
      toMovie(details({ runtime: 60 }, [rd(3, "2026-11-05")]), window, "it", genreNames),
    ).not.toBeNull();
  });

  it("keeps films whose running time TMDB does not know", () => {
    expect(
      toMovie(details({ runtime: 0 }, [rd(3, "2026-11-05")]), window, "it", genreNames),
    ).not.toBeNull();
    expect(
      toMovie(details({ runtime: null }, [rd(3, "2026-11-05")]), window, "it", genreNames),
    ).not.toBeNull();
  });

  it("maps the backdrop and the popularity for the featured pick", () => {
    const film = details({ backdrop_path: "/back.jpg", popularity: 42.5 }, [rd(3, "2026-11-05")]);

    expect(toMovie(film, window, "it", genreNames)).toMatchObject({
      backdropPath: "/back.jpg",
      popularity: 42.5,
    });
  });

  it("keeps a missing backdrop as null", () => {
    const film = details({ backdrop_path: undefined }, [rd(3, "2026-11-05")]);

    expect(toMovie(film, window, "it", genreNames)?.backdropPath).toBeNull();
  });

  it("keeps a missing poster as null", () => {
    const film = details({ poster_path: null }, [rd(3, "2026-11-05")]);

    expect(toMovie(film, window, "it", genreNames)?.posterPath).toBeNull();
  });

  it("drops image paths that are not a plain file name", () => {
    const film = details({ poster_path: "/../evil/x.jpg", backdrop_path: "//evil.example/x.jpg" }, [
      rd(3, "2026-11-05"),
    ]);
    const mapped = toMovie(film, window, "it", genreNames);

    expect(mapped?.posterPath).toBeNull();
    expect(mapped?.backdropPath).toBeNull();
  });
});
