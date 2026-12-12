import Link from "next/link";
import { LessonLink } from "@/components/calculator-help";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getBaseNumber } from "@/lib/base-conversions";
import { conversionGuides, getEquivalences, type ConversionGuide } from "@/lib/conversion-guides";

export function ConversionFallback() {
  return <noscript>Activa JavaScript para usar el conversor.</noscript>;
}

export function GuideExample({ guide }: { guide: ConversionGuide }) {
  return (
    <div className="mt-6 grid gap-6 border-t pt-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="min-w-0">
        <h2 className="bx-section-title">{guide.lesson}</h2>
        <p
          role="math"
          aria-label={`${guide.input} en base ${getBaseNumber(guide.from)} equivale a ${guide.output} en base ${getBaseNumber(guide.to)}`}
          className="mt-3 flex flex-wrap items-baseline gap-x-3 font-mono text-xl"
        >
          <span>
            {guide.input}
            <sub>{getBaseNumber(guide.from)}</sub>
          </span>
          <span>=</span>
          <span className="text-signal">
            {guide.output}
            <sub>{getBaseNumber(guide.to)}</sub>
          </span>
        </p>
        <p className="mt-3">{guide.method}</p>
        <ol className="mt-3 list-decimal space-y-2 pl-5 marker:text-muted-foreground">
          {guide.steps.map((step) => (
            <li key={step} className="pl-2">
              {step}
            </li>
          ))}
        </ol>
      </section>
      <section className="min-w-0 lg:border-l lg:pl-6">
        <h2 className="bx-section-title mb-2" id="equivalencias">
          Equivalencias sin signo
        </h2>
        <Table aria-labelledby="equivalencias" className="[&_td]:py-1.5">
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="pl-0">
                {guide.fromName}
              </TableHead>
              <TableHead scope="col" className="pr-0 text-right">
                {guide.toName}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="font-mono">
            {getEquivalences(guide).map(({ input, output }) => (
              <TableRow key={input}>
                <TableCell className="pl-0">{input}</TableCell>
                <TableCell className="pr-0 text-right">{output}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <LessonLink href="/aprender#tabla">Comparar las cuatro bases</LessonLink>
      </section>
    </div>
  );
}

export function GuideLinks({ current }: { current?: ConversionGuide }) {
  const guides = current
    ? conversionGuides.filter(
        ({ from, to }) =>
          (from === current.to && to === current.from) ||
          (from === current.from && to !== current.to),
      )
    : conversionGuides;

  return (
    <nav aria-labelledby="guias" className="mt-6 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="bx-section-title" id="guias">
          {current ? "Conversiones relacionadas" : "Guías de conversión"}
        </h2>
        {current ? (
          <Link
            href="/conversiones"
            className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-signal"
          >
            Todas las conversiones
          </Link>
        ) : (
          <LessonLink href="/aprender#tabla">Tabla de equivalencias</LessonLink>
        )}
      </div>
      <ul className="mt-2 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((guide) => (
          <li key={guide.slug} className="border-b">
            <Link
              href={guide.href}
              prefetch={false}
              className="flex min-h-11 items-center text-sm font-medium underline decoration-input underline-offset-4 hover:text-signal hover:decoration-current"
            >
              {guide.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-x-6 text-sm">
        <Link
          href="/bases-2-36"
          className="inline-flex min-h-11 items-center text-signal underline underline-offset-4"
        >
          Otras bases y listas de números
        </Link>
        <Link
          href="/texto-binario"
          className="inline-flex min-h-11 items-center text-signal underline underline-offset-4"
        >
          Convertir texto en bytes
        </Link>
      </div>
    </nav>
  );
}
