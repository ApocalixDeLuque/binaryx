import process from "node:process";
import { defineConfig } from "@playwright/test";

const live = process.env.BINARYX_LIVE === "1";
const baseURL = live ? "https://binaryx-web.vercel.app" : "http://127.0.0.1:3917";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/setup-firefox.mjs",
  workers: 2,
  forbidOnly: true,
  timeout: live ? 90_000 : 30_000,
  expect: { timeout: live ? 15_000 : 5_000 },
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
  webServer: live
    ? undefined
    : {
        command: "cd apps/web && bun run start --hostname 127.0.0.1 --port 3917",
        url: baseURL,
        timeout: 60_000,
      },
});
