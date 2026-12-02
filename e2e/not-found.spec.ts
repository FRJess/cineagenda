import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("an unknown address answers 404 with the service page", async ({ page }) => {
  const response = await page.goto("/it/non-esiste");

  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Pagina non trovata · Cineagenda");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Questa pagina non è in cartellone.",
  );
  await expect(page.getByRole("link", { name: "Vai alle uscite" })).toHaveAttribute("href", "/it");
});

test("the English 404 uses English copy", async ({ page }) => {
  const response = await page.goto("/en/missing");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This page is not in the listings.",
  );
});

// The proxy answers these before rendering, so the status is a real 404.
for (const address of ["/it/film/0", "/it/film/abc"]) {
  test(`a film address that is not an id answers 404: ${address}`, async ({ page }) => {
    const response = await page.goto(address);

    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("Pagina non trovata · Cineagenda");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Questa pagina non è in cartellone.",
    );
  });
}

// Only TMDB knows whether a well-formed id exists, and the proxy must not fetch: the page finds
// out after the shell has gone with a 200, so it streams the film 404 and keeps it out of search.
test("a well-formed id TMDB does not know shows the film service page, not indexed", async ({
  page,
}) => {
  await page.goto("/it/film/999999999");

  await expect(page).toHaveTitle("Film non trovato · Cineagenda");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Questo film non è in cartellone.",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
  await expect(page.getByRole("link", { name: "Vai alle uscite" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Cerca su TMDB/ })).toHaveAttribute(
    "href",
    "https://www.themoviedb.org/search",
  );
});

for (const address of [
  "/it/9999-01-01",
  "/it/2025-01-01",
  "/it/2026-13-45",
  "/it/2030-01",
  "/it/2026-11-09?weeks=9",
  "/it?from=9999-01-01",
  "/it?from=abc",
  "/it?from=2026-11-02&to=9999-01-01",
]) {
  test(`dates the calendar cannot reach answer 404: ${address}`, async ({ page }) => {
    const response = await page.goto(address);

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Questa pagina non è in cartellone.",
    );
  });
}

for (const [address, canonical] of [
  ["/it/2026-11-11", "/it/2026-11-09"],
  ["/en/2026-11-09?weeks=1", "/en/2026-11-09"],
  ["/it/2026-11-30?weeks=5&country=fr", "/it/2026-12?country=fr"],
  ["/it?country=fr&from=2026-11-09&to=2026-11-29", "/it/2026-11-09?country=fr&weeks=3"],
] as const) {
  test(`a period has one address: ${address}`, async ({ page, baseURL }) => {
    await page.goto(address);

    await expect(page).toHaveURL(baseURL + canonical);
  });
}

test("a month address shows the weeks of that month", async ({ page }) => {
  await page.goto("/it/2026-12");

  await expect(page.getByRole("region").getByRole("heading", { level: 2 })).toHaveCount(5);
});

test("pages send the security headers", async ({ page }) => {
  const response = await page.goto("/it");
  const headers = response?.headers() ?? {};

  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});

for (const [width, minPoster] of [
  [360, 160],
  [1280, 240],
] as const) {
  test(`at ${width}px the poster is at least ${minPoster}px wide and holds its code`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/fr/introuvable");
    await page.evaluate(() => document.fonts.ready);
    const poster = (await page.locator("[data-part='nf-poster']").boundingBox())!;
    const code = (await page.locator("[data-part='nf-poster'] b").boundingBox())!;

    expect(poster.width).toBeGreaterThanOrEqual(minPoster);
    expect(code.x).toBeGreaterThanOrEqual(poster.x);
    expect(code.x + code.width).toBeLessThanOrEqual(poster.x + poster.width);
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test("the 404 page has no WCAG 2.2 AA violations", async ({ page }) => {
      await page.goto("/it/non-esiste");
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

      expect(results.violations).toEqual([]);
    });
  });
}
