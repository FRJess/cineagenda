import { describe, expect, it } from "vitest";
import type { ListedFilm } from "./match";
import { mergeSources, sourcesAgree } from "./merge";

const ours = (id: number, date: string, ...titles: string[]): ListedFilm => ({ id, titles, date });
const fauxSoir = ours(1, "2027-01-27", "Le Faux Soir");
const river = ours(2, "2027-01-20", "River");

describe("mergeSources", () => {
  it("joins the dates two sites give for a film we list: one entry, sources agree", () => {
    const { listed, unlisted } = mergeSources(
      [fauxSoir],
      [
        { source: "AlloCine", films: [{ title: "Le Faux Soir", date: "2027-01-13" }] },
        { source: "Offi", films: [{ title: "Le faux soir", date: "2027-01-13" }] },
      ],
    );

    expect(unlisted).toEqual([]);
    expect(listed).toEqual([
      {
        ours: fauxSoir,
        dates: [
          { source: "AlloCine", film: { title: "Le Faux Soir", date: "2027-01-13" } },
          { source: "Offi", film: { title: "Le faux soir", date: "2027-01-13" } },
        ],
      },
    ]);
    expect(sourcesAgree(listed[0].dates)).toBe(true);
  });

  it("keeps the site that agrees with us beside the one that does not: sources disagree", () => {
    const { listed } = mergeSources(
      [river],
      [
        { source: "AlloCine", films: [{ title: "River", date: "2027-01-20" }] },
        { source: "Offi", films: [{ title: "River", date: "2027-01-13" }] },
      ],
    );

    expect(listed).toHaveLength(1);
    expect(listed[0].dates.map(({ source, film }) => [source, film.date])).toEqual([
      ["AlloCine", "2027-01-20"],
      ["Offi", "2027-01-13"],
    ]);
    expect(sourcesAgree(listed[0].dates)).toBe(false);
  });

  it("lists a film only one site has with that site alone", () => {
    const { listed } = mergeSources(
      [fauxSoir, river],
      [
        { source: "AlloCine", films: [{ title: "River", date: "2027-01-20" }] },
        { source: "Offi", films: [{ title: "Le Faux Soir", date: "2027-01-13" }] },
      ],
    );

    expect(listed.map(({ ours: film, dates }) => [film.id, dates.map((d) => d.source)])).toEqual([
      [2, ["AlloCine"]],
      [1, ["Offi"]],
    ]);
  });

  it("joins by title the films we do not list, once per film", () => {
    const { listed, unlisted } = mergeSources(
      [river],
      [
        {
          source: "AlloCine",
          films: [
            { title: "Call Me Queen", date: "2027-01-13" },
            { title: "Kung Fu Soccer", date: "2027-01-13" },
          ],
        },
        {
          source: "Offi",
          films: [
            { title: "Call me Queen", date: "2027-01-13" },
            { title: "Chercheurs", date: "2027-01-13" },
          ],
        },
      ],
    );

    expect(listed).toEqual([]);
    expect(unlisted.map(({ dates }) => dates.map((d) => `${d.source} ${d.film.title}`))).toEqual([
      ["AlloCine Call Me Queen", "Offi Call me Queen"],
      ["AlloCine Kung Fu Soccer"],
      ["Offi Chercheurs"],
    ]);
  });

  it("keeps two releases of one title on one site apart", () => {
    const { unlisted } = mergeSources(
      [],
      [
        {
          source: "AlloCine",
          films: [
            { title: "Rocky", date: "2027-01-06" },
            { title: "Rocky", date: "2027-01-13" },
          ],
        },
      ],
    );

    expect(unlisted).toHaveLength(2);
  });

  it("compares with the sites that were read when another one failed", () => {
    // A site in error is left out by the caller: it brings no films to merge.
    const { listed } = mergeSources(
      [fauxSoir],
      [{ source: "AlloCine", films: [{ title: "Le Faux Soir", date: "2027-01-13" }] }],
    );

    expect(listed[0].dates.map((date) => date.source)).toEqual(["AlloCine"]);
  });
});
