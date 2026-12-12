import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3917";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/setup-firefox.mjs",
  workers: 2,
  forbidOnly: true,
  use: {
    baseURL,
    trace: "retain-on-failure",
    reducedMotion: "reduce",
    locale: "es-MX",
  },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 900 } } },
    { name: "firefox", use: { browserName: "firefox", viewport: { width: 768, height: 1024 } } },
    {
      name: "mobile",
      use: {
        browserName: "webkit",
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        colorScheme: "dark",
      },
    },
  ],
  webServer: {
    command: "cd apps/web && bun run start --hostname 127.0.0.1 --port 3917",
    url: baseURL,
    timeout: 60_000,
  },
});
