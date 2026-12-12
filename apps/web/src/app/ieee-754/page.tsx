import { StructuredData } from "@/components/structured-data";
import { ToolHeading } from "@/components/tool-heading";
import { pageMetadata } from "@/lib/seo";
import { FloatConverter } from "./float-converter";

const tool = {
  href: "/ieee-754",
  name: "Conversor IEEE 754",
  description:
    "Convierte entre decimal, bits y hexadecimal en punto flotante de 32 y 64 bits. Examina el signo, el exponente, la fracción y el redondeo de cada número.",
};

export const metadata = pageMetadata(tool.href, tool.name, tool.description);

export default function Ieee754Page() {
  return (
    <main id="main" tabIndex={-1} className="bx-page @container wrap-anywhere">
      <ToolHeading title={tool.name} />
      <p className="mt-2 mb-4 text-sm text-muted-foreground">
        Edita cualquiera de los tres campos para ver cómo se guarda un número en punto flotante.
      </p>
      <noscript>Activa JavaScript para cambiar el ejemplo.</noscript>
      <FloatConverter />
      <div className="mt-7 grid gap-6 border-t pt-6 text-sm leading-relaxed md:grid-cols-2 md:gap-10">
        <section>
          <h2 className="bx-section-title">Cómo se guarda −13.25 en 32 bits</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 marker:text-signal">
            <li>
              El signo es <code>1</code> porque el número es negativo. Su magnitud es 13 + ¼, que en
              binario se escribe <code>1101.01</code>.
            </li>
            <li>
              Mueve el punto tres lugares a la izquierda para obtener <code>1.10101 × 2³</code>.
              Suma el sesgo al exponente y obtienes 3 + 127 = 130, o <code>10000010</code>.
            </li>
            <li>
              El primer 1 queda implícito. Completa <code>10101</code> con 18 ceros para formar la
              fracción. Al agrupar los 32 bits de cuatro en cuatro obtienes{" "}
              <code className="font-medium text-signal">C1540000</code>.
            </li>
          </ol>
        </section>
        <section>
          <h2 className="bx-section-title">¿Por qué cambia 0.1?</h2>
          <p className="mt-3">
            En binario, 0.1 se repite para siempre como <code>0.000110011…</code>. Un número normal
            tiene 24 bits de precisión en formato simple y 53 en doble, incluido el 1 implícito.
          </p>
          <p className="mt-2">
            El conversor redondea una sola vez al valor más cercano. En un empate, elige el que
            termina en un bit 0. Prueba 0.1 en ambas precisiones y compara los decimales exactos.
          </p>
        </section>
      </div>
      <StructuredData type="WebApplication" {...tool} />
    </main>
  );
}
