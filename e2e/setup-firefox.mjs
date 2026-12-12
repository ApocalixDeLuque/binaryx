import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { release, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { firefox } from "@playwright/test";

// On macOS 27, Firefox can fail before it opens its temporary profile.
// Give Playwright its own app-data name. See microsoft/playwright#42768.
export default function setupFirefox(config) {
  if (
    process.platform !== "darwin" ||
    Number.parseInt(release(), 10) < 27 ||
    process.env.XUL_APP_FILE ||
    !config.projects.some((project) => project.use.browserName === "firefox")
  )
    return;

  const resources = resolve(dirname(firefox.executablePath()), "../Resources");
  const original = join(resources, "application.ini");
  const archive = join(resources, "browser", "omni.ja");
  if (!existsSync(original) || !existsSync(archive)) return;
  const settings = readFileSync(original, "utf8");
  if (!settings.includes("Name=Firefox")) return;
  const app = mkdtempSync(join(tmpdir(), "binaryx-playwright-"));
  const ini = join(app, "application.ini");
  symlinkSync(archive, join(app, "omni.ja"));
  writeFileSync(
    ini,
    settings
      .replace("Name=Firefox", "Name=BinaryxPlaywright")
      .replace("EnableProfileMigrator=1", "EnableProfileMigrator=0"),
  );
  process.env.XUL_APP_FILE = ini;
  return () => {
    delete process.env.XUL_APP_FILE;
    rmSync(app, { recursive: true, force: true });
  };
}
