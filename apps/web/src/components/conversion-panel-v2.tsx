import { OperationsTable } from "@/components/operations-table";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { getFormatRange } from "@/lib/binary-math";
import { groupBits, scaledDecimal, storedDecimal } from "@/lib/operations";
import type { NumberValue } from "@/lib/types";

export function ConversionPanelV2({
  numberValue,
  name,
}: {
  numberValue: NumberValue;
  name: "A" | "B";
}) {
  const {
    format,
    rawInt,
    decimal,
    tables: { integerDiv, fracMul },
    A1,
    bin,
  } = numberValue;
  const { fractionalBits, totalBits } = format;
  const { scale } = getFormatRange(format);
  const magnitude = Math.abs(rawInt).toString(2).padStart(totalBits, "0");
  return (
    <AccordionItem value={name}>
      <AccordionTrigger className="py-3 text-base">Conversión del operando {name}</AccordionTrigger>
      <AccordionContent className="space-y-3 [overflow-wrap:anywhere]">
        <p>
          En el formato {format.name}, el bit de la izquierda indica el signo.
          {fractionalBits > 0 &&
            " La entrada se redondea al valor más cercano. Los empates van hacia +∞."}
        </p>
        {fractionalBits > 0 && (
          <div className="space-y-1 font-mono">
            <p>
              {decimal} × {scale} → {rawInt}
            </p>
            <p>
              {rawInt} ÷ {scale} = {storedDecimal(numberValue)}
            </p>
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          {integerDiv.length > 0 && (
            <div className="min-w-0 space-y-2">
              <h4 className="font-medium">Parte entera</h4>
              <OperationsTable label={`Divisiones entre dos del operando ${name}`}>
                <thead>
                  <tr>
                    <th scope="col">División</th>
                    <th scope="col">Cociente</th>
                    <th scope="col">Residuo</th>
                  </tr>
                </thead>
                <tbody>
                  {integerDiv.map(({ quotient, remainder }, index) => (
                    <tr key={index}>
                      <td>{quotient * 2 + remainder} ÷ 2</td>
                      <td>{quotient}</td>
                      <td>{remainder}</td>
                    </tr>
                  ))}
                </tbody>
              </OperationsTable>
              <p className="text-muted-foreground">Los residuos se leen de abajo hacia arriba.</p>
            </div>
          )}
          {fracMul.length > 0 && (
            <div className="min-w-0 space-y-2">
              <h4 className="font-medium">Parte fraccionaria</h4>
              <OperationsTable label={`Multiplicaciones por dos del operando ${name}`}>
                <thead>
                  <tr>
                    <th scope="col">Paso</th>
                    <th scope="col">Fracción × 2</th>
                    <th scope="col">Bit</th>
                  </tr>
                </thead>
                <tbody>
                  {fracMul.map(({ value, bit }, index) => (
                    <tr key={index}>
                      <th scope="row" className="font-mono">
                        {index + 1}
                      </th>
                      <td>{scaledDecimal(value * scale, fractionalBits)}</td>
                      <td>{bit}</td>
                    </tr>
                  ))}
                </tbody>
              </OperationsTable>
              <p className="text-muted-foreground">
                Cada paso duplica la fracción restante. Los bits se leen de arriba hacia abajo.
              </p>
            </div>
          )}
        </div>
        <dl className="divide-y [&>div]:grid [&>div]:gap-1 [&>div]:py-2 sm:[&>div]:grid-cols-[15rem_1fr] [&_dd]:font-mono">
          {A1 && (
            <>
              <div>
                <dt>Magnitud</dt>
                <dd>{groupBits(magnitude, fractionalBits)}</dd>
              </div>
              <div>
                <dt>Invertir los bits (A1)</dt>
                <dd>{groupBits(A1, fractionalBits)}</dd>
              </div>
            </>
          )}
          <div>
            <dt>{A1 ? "Sumar uno a A1 (A2)" : "Complemento a dos (A2)"}</dt>
            <dd>{groupBits(bin, fractionalBits)}</dd>
          </div>
        </dl>
      </AccordionContent>
    </AccordionItem>
  );
}
