import { test, expect } from "@playwright/test";
import axe from "axe-core";

const bases = ["decimal", "binario", "octal", "hexadecimal"];
const pairs = bases.flatMap((from) =>
  bases.filter((to) => from !== to).map((to) => `/conversiones/${from}-a-${to}`),
);
const topics = [
  "bits",
  "bases",
  "conversiones",
  "octal-y-hexadecimal",
  "fracciones",
  "numeros-con-signo",
  "suma-y-resta",
  "multiplicacion",
  "punto-fijo",
  "bytes",
];
const newPaths = [
  "/herramientas",
  "/bases-2-36",
  "/texto-binario",
  "/operaciones-bit-a-bit",
  "/ieee-754",
  "/bits-y-bytes",
];
const paths = [
  ...newPaths,
  "/",
  "/conversiones",
  "/operaciones",
  ...pairs,
  "/aprender",
  ...topics.map((slug) => `/aprender/${slug}`),
];

test("all tools and worked guides ship crawlable HTML and matching canonical URLs", async ({
  browser,
  baseURL,
  request,
}) => {
  test.setTimeout(60000);
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  const titles = new Set();
  const images = new Set();
  const descriptions = new Set();
  const linked = new Set();
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  const locations = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
  expect(locations.map((item) => new URL(item).pathname).sort()).toEqual([...paths].sort());
  const origin = new URL(locations[0]).origin;
  expect(origin).toMatch(/^https:\/\//);
  expect(origin).not.toMatch(/localhost|127\.0\.0\.1/);
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain(origin + "/sitemap.xml");
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response.status(), path).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", /^es/);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("main h1")).toBeVisible();
    const canonical = new URL(path, origin).href;
    const link = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(new URL(link).href).toBe(canonical);
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute("content");
    expect(new URL(ogUrl).href).toBe(canonical);
    const json = await page.locator('script[type="application/ld+json"]').textContent();
    const data = JSON.parse(json);
    expect(data["@context"]).toEqual("https://schema.org");
    const [site, entity, crumbs] = data["@graph"];
    expect(site).toMatchObject({ "@type": "WebSite", name: "Binaryx", url: origin + "/" });
    if (path !== "/") {
      expect(crumbs["@type"]).toBe("BreadcrumbList");
      expect(crumbs.itemListElement.at(-1).item).toBe(canonical);
      for (const [index, item] of crumbs.itemListElement.entries()) {
        expect(item.position).toBe(index + 1);
        expect(locations).toContain(item.item);
      }
    }
    if (path === "/herramientas") expect(entity.mainEntity.numberOfItems).toBe(paths.length - 2);
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(new URL(image).origin).toBe(origin);
    expect(await page.locator('meta[name="twitter:image"]').getAttribute("content")).toBe(image);
    images.add(image);
    expect(entity).toMatchObject({
      "@type":
        path === "/herramientas"
          ? "CollectionPage"
          : pairs.includes(path) || path.startsWith("/aprender")
            ? "LearningResource"
            : "WebApplication",
      inLanguage: "es",
      url: canonical,
    });
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description.length).toBeGreaterThan(30);
    descriptions.add(description);
    titles.add(await page.title());
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    for (const href of await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((a) => a.href))) {
      const target = new URL(href);
      if (target.origin === baseURL) linked.add(target.pathname);
    }
  }
  expect(images.size).toBe(paths.length);
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
  expect([...linked].sort()).toEqual([...paths].sort());
  for (const path of [
    "/conversiones/nonexistent-slug",
    "/conversiones/binario-a-binario",
    "/conversiones/Decimal-a-binario",
    "/aprender/no-existe",
    "/aprender/Bits",
  ]) {
    expect((await page.goto(path)).status(), path).toBe(404);
    await expect(page.locator("main h1")).toHaveText("No encontramos esta página");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/conversiones"]')).toBeVisible();
  }
  // A returning browser can revalidate its cached guide with a 304.
  const guide = "/conversiones/decimal-a-binario";
  expect((await request.get(guide)).status()).toBe(200);
  await page.goto(guide);
  await expect(page.locator("main h1")).toHaveText("Decimal a binario");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    new URL(guide, origin).href,
  );
  await page.close();
});

test("install and missing pages lead back to a working app", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(href)).json();
  expect(manifest.start_url).toBe("/");
  for (const { src } of manifest.icons) expect((await request.get(src)).ok(), src).toBeTruthy();
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(new URL(image).pathname)).ok()).toBeTruthy();
  for (const path of ["/conversiones/binario-a-binario", "/pagina-inexistente"]) {
    const response = await page.goto(path);
    expect(response.status()).toBe(404);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('main a[href="/conversiones"]')).toBeVisible();
    await expect(page.locator('main a[href="/operaciones"]')).toBeVisible();
    await expect(page.locator('header a[href="/"]')).toBeVisible();
  }
});

test("loading calculator scripts keeps surrounding content in place on mobile", async ({
  page,
  browser,
  baseURL,
}) => {
  const viewport = { width: 390, height: 844 };
  await page.setViewportSize(viewport);
  const firstPaint = await browser.newPage({ baseURL, viewport });
  // Keep the server HTML, styles and fonts while withholding the interactive bundle.
  await firstPaint.route("**/*.js*", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  const footerPosition = (view) =>
    view.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return document.querySelector("footer").getBoundingClientRect().top;
    });
  try {
    for (const path of ["/", "/conversiones", "/operaciones", pairs[0]]) {
      await Promise.all([firstPaint.goto(path), page.goto(path)]);
      await expect(firstPaint.locator("main h1")).toBeVisible();
      const field = path === "/" ? "Decimal" : path === "/operaciones" ? "Operando A" : "Entrada";
      await expect(page.getByRole("textbox", { name: field, exact: path === "/" })).toBeEditable();
      const [before, after] = await Promise.all([footerPosition(firstPaint), footerPosition(page)]);
      expect(Math.abs(after - before), path).toBeLessThanOrEqual(8);
    }
  } finally {
    await firstPaint.close();
  }
});

for (const path of [
  ...newPaths,
  "/",
  "/conversiones?from=decimal&to=binary&input=42",
  "/operaciones",
  pairs[0],
  "/aprender",
  "/aprender/bits",
  "/aprender/multiplicacion",
]) {
  test(`accessible controls and responsive layout on ${path}`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.addScriptTag({ content: axe.source });
    const violations = await page.evaluate(async () => {
      const report = await window.axe.run({
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      });
      return report.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]);
    });
    expect(violations).toEqual([]);
    for (const width of [320, 375, 390, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(
          () =>
            page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
          { message: `${path} at ${width}px` },
        )
        .toBeLessThanOrEqual(1);
      for (const tool of ["/conversiones", "/operaciones"]) {
        await expect(page.locator(`header a[href="${tool}"]`)).toBeVisible();
      }
    }
    expect(errors).toEqual([]);
  });
}

test("bit weights recalculate decimal and hexadecimal and open the same number", async ({
  page,
}) => {
  await page.goto("/");
  const register = page.getByRole("region", { name: "Registro de 8 bits" });
  const bits = register.getByRole("button", { name: /^Bit con valor/ });
  await expect(bits).toHaveCount(8);
  const decimal = register.getByRole("textbox", { name: "Decimal", exact: true });
  const hexadecimal = register.getByRole("textbox", { name: "Hexadecimal", exact: true });
  const octal = register.getByRole("textbox", { name: "Octal", exact: true });
  const initial = 45;
  await expect(decimal).toHaveValue(String(initial));
  let value = initial;
  for (let i = 0; i < 8; i++) {
    await bits.nth(i).click();
    value ^= 128 >> i;
    await expect(decimal).toHaveValue(String(value));
    await expect(hexadecimal).toHaveValue(value.toString(16).toUpperCase().padStart(2, "0"));
    await expect(octal).toHaveValue(value.toString(8));
  }
  await register.getByRole("button", { name: "Restablecer el ejemplo" }).click();
  await expect(decimal).toHaveValue(String(initial));
  await expect(hexadecimal).toHaveValue("2D");
  await expect(octal).toHaveValue("55");
  await bits.first().press("Space");
  const edited = initial ^ 128;
  await register.getByRole("link", { name: "Ver el cálculo" }).click();
  await expect(page.getByRole("textbox", { name: "Entrada" })).toHaveValue(
    edited.toString(2).padStart(8, "0"),
  );
  await expect(page.locator("main output[for]")).toHaveText(String(edited));
});

test("the theme survives navigation and can follow the system", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Tema oscuro", { exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.locator('header a[href="/operaciones"]').click();
  await expect(page).toHaveURL(/\/operaciones$/);
  await expect(page.locator("main h1")).toHaveText("Operaciones binarias");
  await page.reload();
  await expect(page.locator("main h1")).toHaveText("Operaciones binarias");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.getByLabel("Tema claro", { exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByLabel("Tema del sistema", { exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});
