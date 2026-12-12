import Link from "next/link";
import { HomeRegister } from "@/components/home-register";
import { StructuredData } from "@/components/structured-data";
import { utilities } from "@/lib/catalog";
import { getBaseName } from "@/lib/base-conversions";
import { conversionGuides } from "@/lib/conversion-guides";
import { homeMetadata } from "@/lib/seo";

import "./home.css";

export const metadata = homeMetadata;

const bases = ["decimal", "binary", "hexadecimal", "octal"] as const;
const exercises = [
  { label: "Suma con acarreo", href: "/operaciones?a=13&b=5", expression: "13 + 5" },
  { label: "Multiplicación de Booth", href: "/operaciones?a=-7&b=3&op=mul", expression: "−7 × 3" },
  {
    label: "Punto fijo",
    href: "/operaciones?a=1.5&b=2.25&op=mul&format=4.4",
    expression: "1.5 × 2.25",
  },
] as const;

export default function Home() {
  return (
    <main id="main" className="bx-page bx-home" tabIndex={-1}>
      <HomeRegister />

      <div className="bx-library" id="guias">
        <nav aria-labelledby="guides-title">
          <h2 id="guides-title" className="bx-section-title">
            Guías de conversión
          </h2>
          <div className="bx-guide-index">
            {bases.map((from) => (
              <div key={from} className="bx-guide-row">
                <h3>{getBaseName(from)}</h3>
                <ul>
                  {conversionGuides
                    .filter((guide) => guide.from === from)
                    .map((guide) => (
                      <li key={guide.slug}>
                        <Link href={guide.href} prefetch={false} aria-label={guide.label}>
                          {guide.toName}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
          <Link className="bx-library-more" href="/aprender#tabla">
            Tabla de conversiones del 0 al 255
          </Link>
        </nav>
        <nav aria-labelledby="exercises-title">
          <h2 id="exercises-title" className="bx-section-title">
            Operaciones binarias
          </h2>
          <ul className="bx-exercises">
            {exercises.map(({ label, href, expression }) => (
              <li key={href}>
                <Link href={href} prefetch={false}>
                  <span>{label}</span>
                  <span className="font-mono">{expression}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="bx-library-more" href="/operaciones">
            Abrir calculadora de operaciones
          </Link>
        </nav>
      </div>
      <nav aria-labelledby="otros-conversores" className="mt-5 border-t pt-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="otros-conversores" className="bx-section-title">
            Más herramientas
          </h2>
          <Link
            href="/herramientas"
            className="inline-flex min-h-11 items-center text-sm text-signal underline underline-offset-4"
          >
            Buscar por tema
          </Link>
        </div>
        <ul className="grid gap-x-6 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {utilities.map(({ href, title }) => (
            <li key={href} className="border-b">
              <Link
                href={href}
                prefetch={false}
                className="flex min-h-11 items-center justify-between gap-2 font-medium hover:text-signal hover:underline underline-offset-4"
              >
                {title}
                <span aria-hidden className="text-signal">
                  ↗
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <StructuredData
        type="WebApplication"
        href="/"
        name="Calculadora binaria"
        description={homeMetadata.description ?? ""}
      />
    </main>
  );
}
