import type { NextConfig } from "next";
import { lessons } from "./src/lib/lessons";
import { getBaseName } from "./src/lib/utils/calculation-helpers";

const nextConfig: NextConfig = {
  typedRoutes: true,
  // A mixed-case request can overwrite a static guide on case-insensitive filesystems.
  experimental: { caseSensitiveRoutes: true },
  rewrites() {
    const bases = (["binary", "decimal", "octal", "hexadecimal"] as const).map((base) =>
      getBaseName(base).toLowerCase(),
    );
    const guides = bases.flatMap((from) =>
      bases.filter((to) => to !== from).map((to) => `${from}-a-${to}`),
    );
    // Rewrites see the raw path before Next decodes percent-encoded guide names.
    const accepted = (slugs: string[]) =>
      slugs.join("|").replace(/[a-z-]/g, (char) => {
        const hex = char.charCodeAt(0).toString(16);
        const byte = hex.replace(/[a-f]/, (digit) => `[${digit}${digit.toUpperCase()}]`);
        return `(?:${char}|%${byte})`;
      });

    // Serve the static 404 before Next 16.3.1 throws NoFallbackError for an unknown pair.
    return [
      {
        source: `/conversiones/:pair((?!(?:${accepted(guides)})/?$)[^/]+)`,
        destination: "/404",
      },
      {
        source: `/aprender/:tema((?!(?:${accepted(lessons.map(({ slug }) => slug))})/?$)[^/]+)`,
        destination: "/404",
      },
    ];
  },
};

export default nextConfig;
