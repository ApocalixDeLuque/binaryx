import { StructuredData } from "@/components/structured-data";
import { ToolHeading } from "@/components/tool-heading";
import { pageMetadata } from "@/lib/seo";
import { AsciiReference } from "./ascii-reference";
import { TextConverter } from "./text-converter";

const tool = {
  href: "/texto-binario",
  name: "Texto a binario y binario a texto",
  description:
    "Convierte texto a binario, hexadecimal y bytes decimales en ambos sentidos. Compara UTF-8 y ASCII con ejemplos y busca los 128 códigos de la tabla ASCII.",
};

export const metadata = pageMetadata(tool.href, tool.name, tool.description);

export default function TextBytesPage() {
  return (
    <main id="main" tabIndex={-1} className="bx-page @container wrap-anywhere">
      <ToolHeading title={tool.name} />
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Escribe texto o pega bytes para ver sus equivalencias. La conversión se hace en tu
        dispositivo.{" "}
        <a href="#ascii" className="font-medium text-signal underline underline-offset-4">
          Ver tabla ASCII
        </a>
      </p>
      <noscript>
        <p className="mt-3 text-sm">
          Activa JavaScript para editar el ejemplo y buscar en la tabla.
        </p>
      </noscript>
      <TextConverter />
      <div className="mt-8 grid items-start gap-8 border-t pt-7 text-sm leading-relaxed md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <section aria-labelledby="ejemplo-titulo" className="min-w-0">
          <h2 id="ejemplo-titulo" className="bx-section-title">
            Cómo se escribe «Año» en UTF-8
          </h2>
          <p className="mt-3">
            Un byte tiene 8 bits. UTF-8 usa de uno a cuatro bytes por punto de código Unicode. En
            «Año» hay tres letras y cuatro bytes.
          </p>
          <ol className="mt-4 list-decimal space-y-3 pl-5 marker:font-medium marker:text-signal">
            <li className="pl-1">
              La <strong>A</strong> vale 65 en ASCII. Como 65 = 64 + 1, activas esos dos bits y
              obtienes <code>01000001</code>, o <code>41</code> en hexadecimal.
            </li>
            <li className="pl-1">
              La <strong>ñ</strong> queda fuera de ASCII. En UTF-8 ocupa dos bytes,{" "}
              <code>C3 B1</code>, que en binario son <code>11000011 10110001</code>.
            </li>
            <li className="pl-1">
              La <strong>o</strong> vale 111 en decimal, <code>01101111</code> en binario y{" "}
              <code>6F</code> en hexadecimal.
            </li>
          </ol>
          <p className="mt-4 rounded-lg bg-muted p-4">
            Para recuperar la palabra, elige <strong>Hexadecimal</strong> y <strong>UTF-8</strong>.
            Pega <code className="font-medium text-signal select-all">41 C3 B1 6F</code>. El
            conversor lee <code>C3 B1</code> como una sola letra.
          </p>
        </section>
        <AsciiReference />
      </div>
      <StructuredData type="WebApplication" {...tool} />
    </main>
  );
}
