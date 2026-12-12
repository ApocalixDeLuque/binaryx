import type { MetadataRoute } from "next";
import { publicEntries } from "@/lib/catalog";
import { siteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...publicEntries.map(({ href }) => href)].map((path) => ({ url: siteUrl(path) }));
}
