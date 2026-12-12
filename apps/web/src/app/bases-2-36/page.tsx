import { StructuredData } from "@/components/structured-data";
import { ToolHeading } from "@/components/tool-heading";
import { pageMetadata } from "@/lib/seo";
import { RadixConverter } from "./radix-converter";

const tool = {
  href: "/bases-2-36",
  name: "Conversor de bases del 2 al 36",
  description:
    "Convierte enteros y fracciones entre las bases 2 y 36. Pega un número por línea, identifica períodos y elige cuántas cifras conservar al redondear o truncar.",
};

export const metadata = pageMetadata(tool.href, tool.name, tool.description);

export default function RadixPage() {
  return (
    <main id="main" tabIndex={-1} className="bx-page @container wrap-anywhere">
      <ToolHeading title={tool.name} />
      <p className="mt-2 mb-4 text-sm text-muted-foreground">
        Escribe un número o pega varios, uno por línea. Usa punto o coma para separar la fracción.
      </p>
      <noscript>Activa JavaScript para cambiar los valores del ejemplo.</noscript>
      <RadixConverter />
      <div className="mt-7 grid gap-7 md:grid-cols-2 md:gap-10">
        <section className="space-y-3" aria-labelledby="radix-example">
          <h2 className="bx-section-title" id="radix-example">
            Ejemplo de base 3 a decimal
          </h2>
          <p>
            En base 3, cada posición vale el triple de la que está a su derecha. Para convertir{" "}
            <strong className="font-mono">102</strong> a decimal, multiplica cada dígito por el
            valor de su posición y suma los productos.
          </p>
          <p className="font-mono font-medium text-signal">1 × 9 + 0 × 3 + 2 × 1 = 11</p>
        </section>
        <section className="space-y-3" aria-labelledby="radix-fraction">
          <h2 className="bx-section-title" id="radix-fraction">
            ¿Qué significa el período?
          </h2>
          <p>
            En base 3, la primera posición después del punto vale un tercio. Por eso{" "}
            <strong className="font-mono">0.1</strong> equivale a{" "}
            <strong className="font-mono">0.(3)</strong> en decimal. Los paréntesis encierran los
            dígitos que se repiten sin fin. Puedes escribirlos así en la entrada.
          </p>
        </section>
      </div>
      <StructuredData type="WebApplication" {...tool} />
    </main>
  );
}
