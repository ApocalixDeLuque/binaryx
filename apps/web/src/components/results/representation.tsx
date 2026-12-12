import { LessonLink } from "@/components/calculator-help";
import { answer } from "@/components/conversion-state";
import { observeOverflow } from "@/components/results/scroll-region";
import { cleanFormattedValue, type ConversionResult } from "@/lib/base-conversions";
import { cn } from "@/lib/utils";

interface RepresentationProps {
  result: ConversionResult;
  signed: boolean;
}

function BitWeight({ exponent, negative }: { exponent: number; negative: boolean }) {
  return (
    <span className="block py-1 text-sm text-muted-foreground">
      {negative && "−"}
      {exponent >= 0 && exponent <= 9 ? (
        2 ** exponent
      ) : (
        <>
          2<sup>{exponent}</sup>
        </>
      )}
    </span>
  );
}

export function Bits({ result, signed }: RepresentationProps) {
  if (result.outputBase !== "binary" && result.inputBase !== "binary") return null;
  const binary =
    result.outputBase === "binary" ? answer(result, signed) : cleanFormattedValue(result.input);
  const [integer, fraction = ""] = binary.replace(/^-/, "").split(".");
  const digits = integer + fraction;
  if (digits.length > 64) return null;
  return (
    <div className="min-w-0">
      <h3 className="font-semibold">Valor de cada bit</h3>
      <div
        className="mt-2 max-w-full overflow-x-auto font-mono"
        role="group"
        aria-label="Bits y pesos de posición"
        ref={observeOverflow}
      >
        <div className="flex w-max min-w-full gap-1">
          {Array.from(digits, (bit, index) => {
            const exponent = integer.length - index - 1;
            return (
              <div
                key={exponent}
                className={cn(
                  "flex flex-1 items-start gap-1",
                  exponent === -1 ? "min-w-12" : "min-w-8 sm:min-w-9",
                )}
              >
                {exponent === -1 && <span className="pt-2">.</span>}
                <div className="flex-1 text-center">
                  <span
                    className={cn(
                      "block rounded-md py-2 font-medium",
                      bit === "1" ? "bg-positive text-signal" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {bit}
                  </span>
                  <BitWeight exponent={exponent} negative={signed && index === 0} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Suma los valores debajo de cada 1.
        {signed && " En C2, la primera posición tiene valor negativo."}
        {binary.startsWith("-") && " Al final, coloca el signo menos."}
      </p>
      <LessonLink href="/aprender/bits">Por qué cada bit vale distinto</LessonLink>
    </div>
  );
}

export function ByteOrder({ result }: { result: ConversionResult }) {
  if (!result.endianness) return null;
  const { bigEndian, littleEndian } = result.endianness;
  return (
    <div>
      <h3 className="font-semibold">Orden de los bytes</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Cada par de cifras hexadecimales representa un byte de 8 bits.
      </p>
      <dl className="mt-2 space-y-2 text-sm">
        <div>
          <dt className="text-muted-foreground">Primero el más significativo (big-endian)</dt>
          <dd className="mt-1 font-mono text-base">{bigEndian.join(" ")}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Primero el menos significativo (little-endian)</dt>
          <dd className="mt-1 font-mono text-base">{littleEndian.join(" ")}</dd>
        </div>
      </dl>
      <LessonLink href="/aprender/bytes">Cómo se guardan los bytes</LessonLink>
    </div>
  );
}

export function Flags({ result, signed, negative }: RepresentationProps & { negative: boolean }) {
  if (
    !result.flags ||
    result.hasFractionalPart ||
    (!signed && result.outputBase !== "binary" && result.inputBase !== "binary")
  )
    return null;
  return (
    <div>
      <h3 className="font-semibold">Banderas</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Un 1 indica que se cumple la condición. Hay desbordamiento si el valor no cabe en los bits
        disponibles.
      </p>
      <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <div className="flex gap-2">
          <dt>Cero (Z)</dt>
          <dd className="font-mono">{Number(result.flags.zero)}</dd>
        </div>
        <div className="flex gap-2">
          <dt>Negativo (N)</dt>
          <dd className="font-mono">{Number(negative)}</dd>
        </div>
        {result.flags.overflow !== undefined && (
          <div className="flex gap-2">
            <dt>Desbordamiento (V)</dt>
            <dd className="font-mono">{Number(result.flags.overflow)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
