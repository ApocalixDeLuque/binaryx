import { test, expect } from "@playwright/test";

test("find a tool or a guide by task, clear the search, recover from a miss", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Herramientas", exact: true }).click();
  const field = page.getByLabel("Buscar por tema o herramienta");
  const links = page.locator("#catalogo a");
  await expect(links).toHaveCount(33);
  for (const [term, href] of [
    ["Mascara", "/operaciones-bit-a-bit"],
    ["UTF-8", "/texto-binario"],
    ["IEEE754", "/ieee-754"],
    ["GiB", "/bits-y-bytes"],
    ["lotes", "/bases-2-36"],
    ["decimal a binario", "/conversiones/decimal-a-binario"],
  ]) {
    await field.fill(term);
    await expect(links.first()).toHaveAttribute("href", href);
  }
  await field.fill("desconocido");
  await expect(links).toHaveCount(0);
  await page.getByRole("button", { name: "Ver todas las herramientas" }).click();
  await expect(field).toBeFocused();
  await field.fill("XOR");
  await field.press("Escape");
  await expect(field).toHaveValue("");
  await field.fill("UTF8");
  await field.press("Enter");
  await expect(page).toHaveURL(/\/texto-binario$/);
});

test("each page has a real 1200 by 630 social image", async ({ request, browserName }) => {
  if (browserName !== "chromium") return;
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const images = new Set();
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const url = new URL(html.match(/<meta property="og:image" content="([^"]+)"/)[1]);
    const response = await request.get(url.pathname);
    expect(response.status(), url.pathname).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    const bytes = await response.body();
    expect(bytes.readUInt32BE(16)).toEqual(1200);
    expect(bytes.readUInt32BE(20)).toEqual(630);
    images.add(url.href);
  }
  expect(images.size).toBe(32);
  expect((await request.get("/tarjetas/no-existe.png")).status()).toBe(404);
});
