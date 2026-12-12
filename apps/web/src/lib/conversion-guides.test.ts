import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  getRewrittenUrl,
  unstable_getResponseFromNextConfig,
} from "next/experimental/testing/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GuidePage, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from "@/app/(routes)/conversiones/[pair]/page";
import IndexPage, { metadata as indexMetadata } from "@/app/(routes)/conversiones/page";
import OperationsLayout, {
  metadata as operationsMetadata,
} from "@/app/(routes)/operaciones/layout";
import { metadata as directoryMetadata } from "@/app/herramientas/page";
import { metadata as radixMetadata } from "@/app/bases-2-36/page";
import { metadata as textMetadata } from "@/app/texto-binario/page";
import { metadata as bitwiseMetadata } from "@/app/operaciones-bit-a-bit/page";
import { metadata as floatMetadata } from "@/app/ieee-754/page";
import { metadata as byteMetadata } from "@/app/bits-y-bytes/page";
import manifest from "@/app/manifest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { ConversionPanel } from "@/components/conversion-panel";
import { StructuredData } from "@/components/structured-data";
import nextConfig from "../../next.config";
import { convertBetweenBases, getBaseNumber } from "./base-conversions";
import { conversionGuides, getEquivalences } from "./conversion-guides";
import { courseMetadata, lessonMetadata } from "./learning-path";
import { lessons } from "./lessons";
import { homeMetadata, resolveSiteOrigin, siteMetadata, siteUrl } from "./seo";

vi.mock("@/components/conversion-panel", () => ({ ConversionPanel: vi.fn(() => null) }));

const bases = ["binario", "decimal", "octal", "hexadecimal"];
const pairs = bases.flatMap((from) =>
  bases.filter((to) => to !== from).map((to) => `${from}-a-${to}`),
);
const paths = [
  "/",
  "/conversiones",
  "/operaciones",
  ...pairs.map((pair) => `/conversiones/${pair}`),
  "/aprender",
  ...lessons.map(({ slug }) => `/aprender/${slug}`),
  "/herramientas",
  "/bases-2-36",
  "/texto-binario",
  "/operaciones-bit-a-bit",
  "/ieee-754",
  "/bits-y-bytes",
];
const props = (pair: string) => ({ params: Promise.resolve({ pair }) });

function readStructuredData(html: Document) {
  const scripts = html.querySelectorAll('script[type="application/ld+json"]');
  expect(scripts).toHaveLength(1);
  const data = JSON.parse(scripts[0].textContent ?? "");
  expect(data["@context"]).toBe("https://schema.org");
  const [site, entity, crumbs] = data["@graph"];
  expect(site).toMatchObject({ "@type": "WebSite", name: "Binaryx", url: siteUrl("/") });
  expect(entity.isPartOf["@id"]).toBe(site["@id"]);
  expect(entity.isAccessibleForFree).toBe(true);
  expect(crumbs["@type"]).toBe("BreadcrumbList");
  expect(crumbs.itemListElement.at(-1).item).toBe(entity.url);
  return entity;
}

describe("Spanish conversion guides", () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL", undefined);
  });
  afterEach(() => vi.unstubAllEnvs());

  it("lets the Vercel static router return a real 404 for missing guides and lessons", async () => {
    vi.stubEnv("VERCEL", "1");
    for (const path of ["/conversiones/decimal-a-decimal", "/aprender/no-existe"]) {
      const response = await unstable_getResponseFromNextConfig({ url: siteUrl(path), nextConfig });
      expect(getRewrittenUrl(response), path).toBeNull();
    }
  });

  it("prerenders every direction once and links to all guides without the panel", () => {
    expect(dynamicParams).toBe(false);
    expect(
      generateStaticParams()
        .map(({ pair }) => pair)
        .sort(),
    ).toEqual([...pairs].sort());
    expect(new Set(conversionGuides.map((guide) => guide.method)).size).toBe(pairs.length);
    const html = new DOMParser().parseFromString(renderToStaticMarkup(IndexPage()), "text/html");
    expect(html.querySelector("main#main.bx-page h1.bx-title")?.textContent).toBe(
      "Conversor de bases",
    );
    const hrefs = Array.from(html.links, (link) => link.getAttribute("href"));
    expect(hrefs.sort()).toEqual(
      [
        ...pairs.map((pair) => `/conversiones/${pair}`),
        "/aprender#tabla",
        "/bases-2-36",
        "/texto-binario",
      ].sort(),
    );
  });

  it.each(conversionGuides)("checks the example and reference values for $slug", (guide) => {
    const { input, output, from, to } = guide;
    const example = convertBetweenBases(input, from, to, undefined, false);
    expect(example.unsignedResult ?? example.output).toBe(output);
    expect(
      Number.parseInt(input, getBaseNumber(from)).toString(getBaseNumber(to)).toUpperCase(),
    ).toBe(output.replace(/^0+(?=.)/, ""));
    const rows = getEquivalences(guide);
    expect(new Set(rows.map((row) => row.input)).size).toBeGreaterThanOrEqual(6);
    for (const row of rows) {
      const converted = convertBetweenBases(row.input, from, to, undefined, false);
      const answer = converted.unsignedResult ?? converted.output;
      expect(answer.padStart(row.output.length, "0")).toBe(row.output);
    }
  });

  it.each(conversionGuides)("keeps $slug readable with the tool unloaded", async (guide) => {
    const content = renderToStaticMarkup(await GuidePage(props(guide.slug)));
    const html = new DOMParser().parseFromString(content, "text/html");
    expect(vi.mocked(ConversionPanel).mock.calls.at(-1)?.[0]).toMatchObject({
      initialFrom: guide.from,
      initialTo: guide.to,
      initialInput: guide.input,
    });
    expect(html.querySelectorAll("main#main h1")).toHaveLength(1);
    expect(html.querySelector("h1")?.textContent).toBe(guide.label);
    expect(html.querySelector("section h2")?.textContent).toBe(guide.lesson);
    expect(html.querySelector("section")?.textContent).toContain(guide.method);
    expect(readStructuredData(html)).toMatchObject({
      "@type": "LearningResource",
      inLanguage: "es",
      name: guide.label,
      url: siteUrl(guide.href),
      description: guide.description,
      about: { "@type": "Thing", name: `Conversión de ${guide.label.toLowerCase()}` },
      learningResourceType: "Ejemplo resuelto",
    });
    expect(Array.from(html.querySelectorAll("ol li"), (item) => item.textContent)).toEqual(
      guide.steps,
    );
    const cells = Array.from(html.querySelectorAll("tbody tr"), (row) =>
      Array.from(row.querySelectorAll("td"), (cell) => cell.textContent),
    );
    expect(cells).toEqual(getEquivalences(guide).map((row) => [row.input, row.output]));
    const hrefs = Array.from(html.links, (link) => link.getAttribute("href"));
    expect(hrefs).toContain(
      `/conversiones/${guide.toName.toLowerCase()}-a-${guide.fromName.toLowerCase()}`,
    );
    expect(hrefs).toContain("/conversiones");
    expect(hrefs).not.toContain(guide.href);
    expect(new Set(hrefs).size).toBeGreaterThanOrEqual(4);
    expect(hrefs).toContain("/aprender#tabla");
    for (const href of hrefs) expect([...paths, "/aprender#tabla"]).toContain(href);
  });

  it("limits the 404 rewrite to unknown single-segment guides", async () => {
    expect(nextConfig.experimental?.caseSensitiveRoutes).toBe(true);
    for (const path of [
      ...paths,
      "/conversiones/%64ecimal-a-binario?input=5",
      "/conversiones/decimal%2Da%2dbinario",
      "/conversiones/a/b",
      "/aprender/%62its",
      "/aprender/bits?ref=1",
    ]) {
      const response = await unstable_getResponseFromNextConfig({ url: siteUrl(path), nextConfig });
      expect(getRewrittenUrl(response), path).toBeNull();
    }
  });

  it.each([
    "nonexistent-slug",
    ...bases.map((base) => `${base}-a-${base}`),
    "decimal-a-pi",
    "constructor",
    "decimal-a-binario-extra",
  ])("rejects %s", async (pair) => {
    const url = siteUrl(`/conversiones/${pair}`);
    const response = await unstable_getResponseFromNextConfig({ url, nextConfig });
    expect(getRewrittenUrl(response)).toBe(siteUrl("/404"));
    await expect(GuidePage(props(pair))).rejects.toThrow(/404/);
    await expect(generateMetadata(props(pair))).rejects.toThrow(/404/);
  });
});

describe("Indexing and installation", () => {
  it("describes each working tool at its own canonical URL", () => {
    const tools = [
      {
        node: IndexPage(),
        name: "Conversor de bases",
        path: "/conversiones",
        metadata: indexMetadata,
      },
      {
        node: OperationsLayout({ children: null }),
        name: "Operaciones binarias",
        path: "/operaciones",
        metadata: operationsMetadata,
      },
    ];
    for (const { node, name, path, metadata } of tools) {
      const html = new DOMParser().parseFromString(renderToStaticMarkup(node), "text/html");
      expect(readStructuredData(html)).toMatchObject({
        "@type": "WebApplication",
        name,
        inLanguage: "es",
        url: siteUrl(path),
        description: metadata.description,
        applicationCategory: "EducationalApplication",
      });
    }
  });

  it("preserves less-than signs without breaking the JSON-LD script element", () => {
    const description = 'A < B </script><b>texto</b> & "cita"';
    const markup = renderToStaticMarkup(
      StructuredData({
        type: "WebApplication",
        name: "Prueba",
        href: "/conversiones",
        description,
      }),
    );
    const html = new DOMParser().parseFromString(markup, "text/html");
    expect(html.querySelector("b")).toBeNull();
    expect(readStructuredData(html).description).toBe(description);
  });

  it("keeps canonical URLs on a stable HTTPS origin", () => {
    for (const input of [
      undefined,
      "bad-url",
      "http://localhost:3001",
      "https://localhost:3001",
      "https://localhost.",
      "https://127.0.0.1",
      "https://[::1]",
      "https://binaryx-web-git-test.vercel.app",
      "https://user:pass@demo.example.com",
    ]) {
      expect(resolveSiteOrigin(input)).toBe("https://binaryx-web.vercel.app");
    }
    expect(resolveSiteOrigin("https://binaryx.example.com/?from=preview")).toBe(
      "https://binaryx.example.com",
    );
  });

  it("includes only canonical pages in the sitemap and uses matching social metadata", async () => {
    const pages = [
      homeMetadata,
      indexMetadata,
      operationsMetadata,
      ...(await Promise.all(pairs.map((pair) => generateMetadata(props(pair))))),
      courseMetadata,
      ...lessons.map(lessonMetadata),
      directoryMetadata,
      radixMetadata,
      textMetadata,
      bitwiseMetadata,
      floatMetadata,
      byteMetadata,
    ];
    expect(robots().sitemap).toBe(siteUrl("/sitemap.xml"));
    expect(
      sitemap()
        .map(({ url }) => url)
        .sort(),
    ).toEqual(paths.map(siteUrl).sort());
    expect(new Set(pages.map((page) => page.title)).size).toBe(paths.length);
    expect(new Set(pages.map((page) => page.description)).size).toBe(paths.length);
    for (const [index, page] of pages.entries()) {
      const url = siteUrl(paths[index]);
      expect(page.alternates?.canonical).toBe(url);
      expect(page.openGraph).toMatchObject({ url, locale: "es_MX", title: page.title });
      expect(page.twitter).toMatchObject({ card: "summary_large_image", title: page.title });
      expect(page.twitter?.images).toEqual(page.openGraph?.images);
    }
  });

  it("keeps the legacy manifest in sync and ships correctly sized install and social images", () => {
    const publicFile = (path: string) =>
      readFileSync(join(import.meta.dirname, "../../public", path));
    const app = manifest();
    expect(siteMetadata.manifest).toBe("/manifest.webmanifest");
    expect(app).toMatchObject({ start_url: "/", scope: "/", lang: "es" });
    expect(JSON.parse(publicFile("/favicon/site.webmanifest").toString())).toEqual(app);
    expect(app.icons?.map((icon) => icon.sizes)).toEqual(["192x192", "512x512"]);
    for (const { src, sizes } of app.icons ?? []) {
      const png = publicFile(src);
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(sizes);
    }
    const image = publicFile("/binaryx-social.png");
    expect(homeMetadata.openGraph?.images).toMatchObject([
      {
        url: siteUrl("/binaryx-social.png"),
        width: image.readUInt32BE(16),
        height: image.readUInt32BE(20),
      },
    ]);
  });
});
