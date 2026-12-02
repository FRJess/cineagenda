import { defineConfig, devices } from "@playwright/test";

// Not 3000: a running `pnpm dev` must never be picked up in place of the production server.
const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // The production build, not `next dev`: dev compiles a route on its first visit and pushes HMR
  // reloads to every open tab, so a click could land before the page existed and fail at random.
  webServer: {
    command: "pnpm build && pnpm start --port 3100",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
