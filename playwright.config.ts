import { defineConfig, devices } from "@playwright/test";

// Runs against a production build (`bun run build` first; `bun run verify` does both).
const PORT = 3200;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  timeout: 90_000, // several specs walk every route
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: { ...devices["iPhone 15"], colorScheme: "dark" } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, colorScheme: "light" } },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : { command: `bunx next start -p ${PORT}`, port: PORT, reuseExistingServer: true, timeout: 60_000 },
});
