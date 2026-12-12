import Link from "next/link";
import { StructuredData } from "@/components/structured-data";
import { ToolHeading } from "@/components/tool-heading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { bitsPerUnit } from "@/lib/digital-units";
import { pageMetadata } from "@/lib/seo";
import { DigitalConverter } from "./digital-converter";

const tool = {
  href: "/bits-y-bytes",
  name: "Conversor de bits y bytes",
  description:
    "Convierte bits y bytes, compara kB con KiB, MB con MiB y GB con GiB. Calcula el tiempo de descarga de un archivo según tu velocidad en Mbps o MB/s.",
};

export const metadata = pageMetadata(tool.href, tool.name, tool.description);

const pairs = [
  ["kB", "KiB"],
  ["MB", "MiB"],
  ["GB", "GiB"],
  ["TB", "TiB"],
] as const;

export default function DigitalUnitsPage() {
  return (
    <main id="main" tabIndex={-1} className="bx-page @container wrap-anywhere">
      <ToolHeading title={tool.name} />
      <p className="mt-2 mb-4 text-sm text-muted-foreground">
        Un byte (B) equivale a 8 bits (b). Escribe el tamaño de un archivo para convertirlo y
        estimar cuánto tardará en descargarse.
      </p>
      <noscript>Activa JavaScript para cambiar los valores del ejemplo.</noscript>
      <DigitalConverter />
      <div className="mt-6 grid gap-6 border-t pt-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="min-w-0">
          <h2 className="bx-section-title" id="prefijos">
            ¿Qué cambia entre kB y KiB?
          </h2>
          <p className="my-3 text-sm leading-relaxed">
            Cada salto de unidad multiplica por 1000 en el sistema decimal y por 1024 en el binario.
            Por eso 1 KiB contiene 24 bytes más que 1 kB.
          </p>
          <Table aria-labelledby="prefijos" className="table-fixed">
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead scope="col" className="whitespace-normal">
                  Decimal (SI)
                </TableHead>
                <TableHead scope="col" className="whitespace-normal">
                  Binario (IEC)
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pairs.map((pair) => (
                <TableRow key={pair[0]}>
                  {pair.map((unit) => (
                    <TableCell key={unit} className="whitespace-normal">
                      <span className="font-medium">1 {unit}</span>{" "}
                      <span className="block tabular-nums wrap-anywhere sm:inline">
                        = {(bitsPerUnit[unit] / 8).toLocaleString("en-US").replaceAll(",", " ")} B
                      </span>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
        <section className="min-w-0 text-sm leading-relaxed lg:border-l lg:pl-6">
          <h2 className="bx-section-title">¿Cuánto tarda en descargarse 1 GB?</h2>
          <p className="mt-3">
            Una conexión de 100 Mbps transmite 100 megabits por segundo. Divide entre 8 para obtener
            la velocidad en megabytes por segundo.
          </p>
          <p className="my-3 font-mono text-base font-medium text-signal">100 Mbps = 12.5 MB/s</p>
          <p>
            Un archivo de 1 GB pesa 1000 MB. Si divides 1000 entre 12.5, obtienes 80 segundos de
            descarga. Con 100 MB/s, el mismo archivo tardaría 10 segundos.
          </p>
          <Link
            href="/aprender/bits"
            className="mt-2 inline-flex min-h-11 items-center text-signal underline underline-offset-4 hover:text-foreground"
          >
            Aprende cómo se forma un byte
          </Link>
        </section>
      </div>
      <StructuredData type="WebApplication" {...tool} />
    </main>
  );
}
