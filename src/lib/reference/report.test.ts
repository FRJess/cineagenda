import { describe, expect, it } from "vitest";
import { type CountryReport, renderReport } from "./report";

const base: CountryReport = {
  country: "IT",
  references: ["ComingSoon.it"],
  errors: [],
  differentDate: [],
  missingDate: [],
  leftOut: 0,
};

const france: CountryReport = { ...base, country: "FR", references: ["AlloCine", "Offi"] };

const render = (report: CountryReport): string =>
  renderReport([report], "2026-11-18", "2026-12-13");
const edit = (id: number): string =>
  `https://www.themoviedb.org/movie/${id}/edit?active_nav_item=release_information`;
const on = (source: string, title: string, date: string) => ({ source, film: { title, date } });

describe("renderReport", () => {
  it("is empty when no country has anything to fix", () => {
    expect(render(base)).toBe("");
    expect(render({ ...base, leftOut: 3 })).toBe("");
    expect(render({ ...france, leftOut: 3 })).toBe("");
  });

  it("reads as before for a country with one reference site", () => {
    const report = render({
      ...base,
      differentDate: [
        {
          ours: { id: 1400336, titles: ["Ti presento i Fotter"], date: "2026-11-26" },
          dates: [on("ComingSoon.it", "Ti Presento i Fotter", "2026-11-25")],
        },
      ],
      missingDate: [
        { id: 42, title: "Mustang", dates: [on("ComingSoon.it", "Mustang", "2026-11-23")] },
        { id: 43, title: "Zug", dates: [on("ComingSoon.it", "Train", "2026-12-04")] },
      ],
      leftOut: 2,
    });

    expect(report)
      .toBe(`Cinema releases from 2026-11-18 to 2026-12-13, compared with the reference sites of each country.
A difference is a hint, not a verdict: a reference can be wrong too. Fix on TMDB what is wrong there.

## IT

### Different date (1)

- [Ti presento i Fotter](${edit(1400336)}): TMDB 2026-11-26, ComingSoon.it 2026-11-25

### On TMDB without a cinema date for IT (2)

- 2026-11-23 [Mustang](${edit(42)})
- 2026-12-04 Train: [Zug](${edit(43)})

Left out: 2 on ComingSoon.it with nothing to fix (shorts, stage shows, re-releases, films not on TMDB).`);
  });

  it("splits the different dates of a country with two sites: agreeing sources first", () => {
    const report = render({
      ...france,
      differentDate: [
        {
          ours: { id: 3, titles: ["River"], date: "2027-01-20" },
          dates: [on("AlloCine", "River", "2027-01-20"), on("Offi", "River", "2027-01-13")],
        },
        {
          ours: { id: 1, titles: ["Le Faux Soir"], date: "2027-01-27" },
          dates: [
            on("AlloCine", "Le Faux Soir", "2027-01-13"),
            on("Offi", "Le Faux Soir", "2027-01-13"),
          ],
        },
        {
          ours: { id: 2, titles: ["Lovebirds"], date: "2027-01-20" },
          dates: [on("Offi", "Lovebirds", "2027-01-27")],
        },
      ],
      leftOut: 14,
    });

    expect(report).toContain(`## FR

### Different date, sources agree (2)

- [Lovebirds](${edit(2)}): TMDB 2027-01-20, Offi 2027-01-27
- [Le Faux Soir](${edit(1)}): TMDB 2027-01-27, AlloCine 2027-01-13, Offi 2027-01-13

### Different date, sources disagree (1)

- [River](${edit(3)}): TMDB 2027-01-20, AlloCine 2027-01-20, Offi 2027-01-13

Left out: 14 on AlloCine and Offi with nothing to fix (shorts, stage shows, re-releases, films not on TMDB).`);
    expect(report).not.toContain("### Different date (");
  });

  it("names the sites of a film with no cinema date, one line per film", () => {
    const report = render({
      ...france,
      missingDate: [
        {
          id: 8,
          title: "Kung Fu Soccer",
          dates: [
            on("AlloCine", "Kung Fu Soccer", "2027-01-13"),
            on("Offi", "Kung Fu Soccer", "2027-01-14"),
          ],
        },
        {
          id: 7,
          title: "Call Me Queen",
          dates: [
            on("AlloCine", "Call Me Queen", "2027-01-13"),
            on("Offi", "Call me Queen", "2027-01-13"),
          ],
        },
        { id: 9, title: "Zug", dates: [on("Offi", "Train", "2027-01-15")] },
      ],
    });

    expect(report).toContain(`### On TMDB without a cinema date for FR (3)

- [Kung Fu Soccer](${edit(8)}): AlloCine 2027-01-13, Offi 2027-01-14
- 2027-01-13 [Call Me Queen](${edit(7)}) (AlloCine, Offi)
- 2027-01-15 Train: [Zug](${edit(9)}) (Offi)`);
  });

  it("says when the only reference could not be read", () => {
    const report = render({
      ...base,
      country: "US",
      references: ["The Numbers"],
      errors: [{ source: "The Numbers", message: "The Numbers answered 403" }],
    });

    expect(report).toContain("## US");
    expect(report).toContain(
      "The Numbers could not be read: The Numbers answered 403. No comparison.",
    );
  });

  it("says which site failed and compares with the other", () => {
    const report = render({
      ...france,
      errors: [{ source: "Offi", message: "Offi answered 503" }],
      differentDate: [
        {
          ours: { id: 1, titles: ["Le Faux Soir"], date: "2027-01-27" },
          dates: [on("AlloCine", "Le Faux Soir", "2027-01-13")],
        },
      ],
      leftOut: 5,
    });

    expect(report).toContain(
      "Offi could not be read: Offi answered 503. Compared with AlloCine only.",
    );
    expect(report).toContain("### Different date, sources agree (1)");
    expect(report).toContain("Left out: 5 on AlloCine with nothing to fix");
  });

  it("says when every site of a country failed", () => {
    const report = render({
      ...france,
      errors: [
        { source: "AlloCine", message: "AlloCine answered 500" },
        { source: "Offi", message: "Offi answered 503" },
      ],
    });

    expect(report).toContain("AlloCine could not be read: AlloCine answered 500. No comparison.");
    expect(report).toContain("Offi could not be read: Offi answered 503. No comparison.");
  });

  it("escapes brackets in titles", () => {
    const report = render({
      ...base,
      missingDate: [
        { id: 7, title: "Odd [cut]", dates: [on("ComingSoon.it", "Odd [cut]", "2026-11-20")] },
      ],
    });

    expect(report).toContain("[Odd \\[cut\\]]");
  });
});
