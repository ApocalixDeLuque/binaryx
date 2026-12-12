import { StructuredData } from "@/components/structured-data";
import { ToolHeading } from "@/components/tool-heading";
import { pageMetadata } from "@/lib/seo";
import { BitwiseCalculator } from "./calculator";

const tool = {
  href: "/operaciones-bit-a-bit",
  name: "Operaciones bit a bit",
  description:
    "Calcula AND, OR, XOR, NOT, desplazamientos y rotaciones de 4 a 64 bits. Compara cada columna y lee el resultado con y sin signo.",
};

export const metadata = pageMetadata(tool.href, tool.name, tool.description);

const truthTable = [
  [0, 0, 0, 0, 0, 1],
  [0, 1, 0, 1, 1, 1],
  [1, 0, 0, 1, 1, 0],
  [1, 1, 1, 1, 0, 0],
];

export default function BitwisePage() {
  return (
    <main id="main" tabIndex={-1} className="bx-page @container wrap-anywhere">
      <ToolHeading title={tool.name} />
      <p className="mt-2 mb-4 text-sm text-muted-foreground">
        Prueba AND, OR, XOR, NOT, desplazamientos y rotaciones. Sigue el resultado en la fila R. El
        bit 0 está a la derecha.
      </p>
      <noscript>Activa JavaScript para cambiar los valores del ejemplo.</noscript>
      <BitwiseCalculator />
      <div className="mt-7 grid gap-7 md:grid-cols-2 md:gap-10">
        <section aria-labelledby="mask-title">
          <h2 id="mask-title" className="bx-section-title">
            Cómo aplicar una máscara
          </h2>
          <p className="mt-3 text-pretty">
            Una máscara indica qué bits quieres conservar. Para leer los últimos cuatro bits de 173,
            usa AND con el número 15.
          </p>
          <p className="my-3 font-mono font-medium text-signal [overflow-wrap:anywhere]">
            10101101 AND 00001111 = 00001101
          </p>
          <p className="text-pretty">
            Los cuatro ceros de la máscara borran la parte izquierda. Los cuatro unos dejan intactos
            los bits de la derecha. Queda <span className="font-mono">1101</span>, que vale 13 en
            decimal.
          </p>
        </section>
        <section aria-labelledby="truth-title">
          <h2 id="truth-title" className="bx-section-title">
            Tabla de verdad
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Busca el par de bits A y B de una columna. NOT solo invierte A.
          </p>
          <table aria-labelledby="truth-title" className="mt-2 w-full text-center text-sm">
            <thead>
              <tr className="border-b">
                {["A", "B", "AND", "OR", "XOR", "NOT A"].map((label) => (
                  <th key={label} scope="col" className="py-2 font-semibold">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y font-mono">
              {truthTable.map((row) => (
                <tr key={row.join("")}>
                  {row.map((value, index) => (
                    <td key={index} className={index < 2 ? "bg-muted py-1.5" : "py-1.5"}>
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <StructuredData type="WebApplication" {...tool} />
    </main>
  );
}
