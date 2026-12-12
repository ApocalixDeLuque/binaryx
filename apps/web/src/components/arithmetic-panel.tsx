import { OperationsTable } from "@/components/operations-table";
import { cn } from "@/lib/utils";
import type { Calculation } from "@/lib/operations";

export function ArithmeticPanel({ data }: { data: Extract<Calculation, { method: "sum" }> }) {
  const {
    operandA,
    operandB,
    result: { result, carryMap, flags },
  } = data;
  const { integerBits, fractionalBits } = operandA.format;
  const words = [
    ["Acarreo", carryMap],
    ["A", operandA.bin],
    ["B", operandB.bin],
    ["Suma", result],
  ];
  const indicators = [
    ["C", "Acarreo final"],
    ["V", "Desbordamiento con signo"],
    ["Z", "Resultado igual a cero"],
    ["N", "Resultado negativo"],
  ] as const;
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-6">
      <div className="min-w-0 space-y-3">
        <OperationsTable
          label="Suma por columnas en complemento a dos"
          className="text-center [&_th]:px-2 [&_th]:text-left [&_td]:min-w-5 [&_td]:px-0 [&_td]:text-base sm:[&_th]:px-3 sm:[&_td]:min-w-8"
        >
          <tbody>
            {words.map(([label, bits]) => (
              <tr
                key={label}
                className={cn(label === "Suma" && "border-t-2 bg-muted/50 font-medium")}
              >
                <th scope="row" className="sticky left-0 w-px bg-card">
                  {label}
                </th>
                {bits.split("").map((bit, index) => (
                  <td
                    key={index}
                    className={cn(
                      bit === "1" && label === "Acarreo" && "bg-positive text-signal",
                      label === "Suma" && "text-signal",
                      index === integerBits && "border-l-2 border-foreground",
                      (index - integerBits) % 4 === 0 &&
                        index > 0 &&
                        index !== integerBits &&
                        "border-l",
                    )}
                  >
                    {bit}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </OperationsTable>
        <p className="text-muted-foreground">
          Suma desde la derecha. En binario, 1 + 1 da 10. Escribe 0 y lleva el 1 a la izquierda. Ese
          1 aparece en la fila Acarreo, sobre la columna que lo produjo.
          {fractionalBits > 0 && " La línea gruesa separa la parte fraccionaria."}
        </p>
      </div>
      <div>
        <dl className="divide-y">
          {indicators.map(([flag, label]) => (
            <div key={flag} className="flex items-baseline justify-between gap-3 py-2">
              <dt>{label}</dt>
              <dd className="shrink-0 font-mono font-medium">
                {flag} = {Number(flags[flag])}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-muted-foreground">
          Una bandera vale 1 si se cumple la condición. C indica que salió un 1 por la izquierda. V
          indica que la suma con signo quedó fuera del rango.
        </p>
      </div>
    </div>
  );
}
