import type { Metadata } from "next";

const productionOrigin = "https://binaryx-web.vercel.app";

export function resolveSiteOrigin(configured?: string): string {
  if (!configured) return productionOrigin;
  try {
    const url = new URL(configured);
    const host = url.hostname;
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !host.includes(".") ||
      host.endsWith(".") ||
      /(^|\.)(localhost|local|vercel\.app)$/.test(host) ||
      /^\d+\.\d+\.\d+\.\d+$/.test(host)
    ) {
      return productionOrigin;
    }
    return url.origin;
  } catch {
    return productionOrigin;
  }
}

const origin = resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL);

export function siteUrl(path: string) {
  return new URL(path, origin).href;
}

export function socialPath(path: string) {
  return path === "/"
    ? "/binaryx-social.png"
    : `/tarjetas/${path.slice(1).replaceAll("/", "-")}.png`;
}

export function pageMetadata(path: string, heading: string, description: string): Metadata {
  const title = `${heading} | Binaryx`;
  const url = siteUrl(path);
  const socialImage = {
    url: siteUrl(socialPath(path)),
    width: 1200,
    height: 630,
    alt: title,
  };
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    openGraph: {
      type: "website",
      siteName: "Binaryx",
      locale: "es_MX",
      title,
      description,
      url,
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
  };
}

export const homeMetadata: Metadata = pageMetadata(
  "/",
  "Conversor de bases y calculadora binaria",
  "Convierte entre binario, decimal, octal y hexadecimal. Explora bases de 2 a 36, texto ASCII y UTF-8, lógica bit a bit y cálculos con signo paso a paso.",
);

export const siteMetadata: Metadata = {
  metadataBase: new URL(origin),
  applicationName: "Binaryx",
  title: homeMetadata.title,
  description: homeMetadata.description,
  icons: {
    icon: [
      { url: "/favicon/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon/favicon-32x32.png", type: "image/png", sizes: "32x32" },
    ],
    apple: "/favicon/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
};
