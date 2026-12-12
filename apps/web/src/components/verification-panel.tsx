import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  bitCount,
  groupBits,
  resultDecimal,
  storedDecimal,
  verifyCalculation,
  type Calculation,
} from "@/lib/operations";

export function VerificationPanel({ data }: { data: Calculation }) {
  const { operandA, operandB, operation, result } = data;
  const { fractionalBits } = operandA.format;
  const { matches, decimal, binary } = verifyCalculation(data);
  const b = storedDecimal(operandB);
  return (
    <AccordionItem value="verify">
      <AccordionTrigger className="py-3 text-base">
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          Verificación
          <span className={matches ? "text-sm text-success" : "text-sm text-destructive"}>
            {matches ? "Coincide" : "No coincide"}
          </span>
        </span>
      </AccordionTrigger>
      <AccordionContent className="space-y-3 [overflow-wrap:anywhere]">
        <p>Operación con los valores almacenados en {data.format}</p>
        <p className="font-mono">
          {storedDecimal(operandA)} {operation} {operandB.isNegative ? `(${b})` : b}
        </p>
        <dl className="divide-y">
          {[
            ["Esperado", decimal, binary],
            ["Obtenido", resultDecimal(data), result.result],
          ].map(([label, number, bits]) => (
            <div key={label} className="grid gap-1 py-2 sm:grid-cols-[7rem_1fr_2fr] sm:gap-4">
              <dt>{label}</dt>
              <dd className="font-mono">{number}</dd>
              <dd className="font-mono">{groupBits(bits, fractionalBits)}</dd>
            </div>
          ))}
        </dl>
        {data.method === "sum" && (
          <p className="text-muted-foreground">
            La comprobación usa {bitCount(operandA.format.totalBits)} a partir de la derecha.
          </p>
        )}
        {data.method === "fixed" && (
          <p className="text-muted-foreground">
            La comprobación usa el cociente y el residuo del producto para aplicar el redondeo y la
            saturación.
          </p>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}
