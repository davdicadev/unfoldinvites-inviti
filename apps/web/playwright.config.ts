import { defineConfig, devices } from "@playwright/test";

/**
 * Test end-to-end in locale: servono Supabase locale (npm run db:start) e .env.local
 * (npm run env:local). L'app viene compilata e avviata in modalità produzione.
 */
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    locale: "it-IT",
    // Scelte sui cookie già fatte: il banner non copre i pulsanti (ha i suoi test in privacy.spec.ts).
    storageState: "tests/e2e/consent.json",
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "npm run build && npm run start -- -p 3000",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
    {
      // Worker degli inviti (R2 emulato in locale).
      command: "npm run dev -w workers/invites",
      cwd: "../..",
      url: "http://localhost:8787/_health",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
