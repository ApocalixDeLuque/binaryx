import { getFormatRange } from "@/lib/binary-math";
import {
  bitCount,
  groupBits,
  hexWord,
  resultDecimal,
  scaledDecimal,
  storedDecimal,
  type Calculation,
} from "@/lib/operations";
import type { RoundingMode } from "@/lib/types";

const explanations = {
  nearest: "Al más cercano. Los empates van hacia +∞.",
  "half-away": "Al más cercano. Los empates se alejan de cero.",
  trunc: "Hacia cero. Se descarta la fracción.",
  floor: "Hacia abajo. Se elige el entero menor o igual.",
} satisfies Record<RoundingMode, string>;

export function FixedPointPanel({ data }: { data: Extract<Calculation, { method: "fixed" }> }) {
  const { operandA, operandB, roundingMode, result } = data;
  const { Af, Bf, productExact, productBin, roundedExact, shifted, saturated } = result;
  const { format } = operandA;
  const { scale } = getFormatRange(format);
  return (
    <ol className="list-decimal space-y-3 pl-5 marker:font-medium [overflow-wrap:anywhere] [&_li]:pl-1 [&_p]:mt-1">
      <li>
        <h4 className="font-medium">Enteros almacenados en Q{format.name}</h4>
        <p className="text-muted-foreground">
          Q{format.name} reserva {bitCount(format.fractionalBits)} para la fracción. Para guardar
          cada número como entero, multiplícalo por 2<sup>{format.fractionalBits}</sup> = {scale} y
          redondea al entero más cercano.
        </p>
        <p className="font-mono">
          A = {storedDecimal(operandA)} × {scale} = {Af} ({hexWord(operandA.bin)})
        </p>
        <p className="font-mono">
          B = {storedDecimal(operandB)} × {scale} = {Bf} ({hexWord(operandB.bin)})
        </p>
      </li>
      <li>
        <h4 className="font-medium">Producto de {productBin.length} bits</h4>
        <p className="font-mono">
          {Af} × {Bf} = {productExact}
        </p>
        <p className="font-mono">
          {groupBits(productBin)} ({hexWord(productBin)})
        </p>
      </li>
      <li>
        <h4 className="font-medium">Ajuste de escala y redondeo</h4>
        <p className="text-muted-foreground">
          Al multiplicar, la escala aparece dos veces. Divide entre {scale} para volver a la escala
          inicial. {explanations[roundingMode]}
        </p>
        <p className="font-mono">
          {productExact} ÷ {scale} = {scaledDecimal(productExact, format.fractionalBits)} →{" "}
          {roundedExact}
        </p>
        {saturated && (
          <p>
            El entero {roundedExact} excede el rango y se limita a {shifted}.
          </p>
        )}
      </li>
      <li>
        <h4 className="font-medium">Conversión a decimal</h4>
        <p className="font-mono">
          {shifted} ÷ {scale} = {resultDecimal(data)}
        </p>
      </li>
    </ol>
  );
}
