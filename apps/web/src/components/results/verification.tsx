import { useMemo } from "react";
import { answer } from "@/components/conversion-state";
import { NumberWithBase } from "@/components/formatted-number";
import {
  cleanFormattedValue,
  convertBetweenBases,
  getBaseName,
  type ConversionResult,
} from "@/lib/base-conversions";

function normalize(value: string): string {
  const [integer, fraction = ""] = value.replace(/^-/, "").split(".");
  const whole = integer.replace(/^0+/, "") || "0";
  let end = fraction.length;
  while (end && fraction[end - 1] === "0") end--;
  const tail = fraction.slice(0, end);
  const sign = value.startsWith("-") && (whole !== "0" || tail) ? "-" : "";
  return sign + whole + (tail ? "." + tail : "");
}

export function verifyConversion(result: ConversionResult, signed: boolean) {
  const input = cleanFormattedValue(result.input).toUpperCase();
  const { inputBase, outputBase } = result;
  try {
    const reverse = convertBetweenBases(
      answer(result, signed),
      outputBase,
      inputBase,
      undefined,
      false,
      signed && inputBase === "binary" ? input.length : undefined,
    );
    const value = answer(reverse, signed);
    const rounded = Boolean(result.rounding || reverse.rounding);
    if (signed && outputBase === "decimal") {
      // A shorter C2 word has the same value when extended with its sign bit.
      const fill = inputBase === "binary" ? "1" : "F";
      const width = Math.max(input.length, value.length);
      const matches = input.padStart(width, fill) === value.padStart(width, fill);
      return { value, matches, rounded, extended: matches && input.length !== value.length };
    }
    const terms =
      inputBase === "decimal" &&
      !signed &&
      !rounded &&
      !input.startsWith("-") &&
      !reverse.stepsTruncated &&
      reverse.steps.length <= 16
        ? reverse.steps
            .map((step) => step.output)
            .filter((term) => term !== "0")
            .reverse()
        : [];
    return {
      value,
      matches: normalize(input) === normalize(value),
      rounded,
      extended: false,
      terms,
    };
  } catch {
    return null;
  }
}

interface VerificationProps {
  result: ConversionResult;
  signed: boolean;
  grouped: boolean;
}

export function Verification({ result, signed, grouped }: VerificationProps) {
  const check = useMemo(() => verifyConversion(result, signed), [result, signed]);
  return (
    <div className="min-w-0 space-y-2 wrap-anywhere">
      <h3 className="font-semibold">Comprobación</h3>
      {check ? (
        <>
          <p className="font-mono">
            {check.terms && check.terms.length > 1 ? (
              check.terms.join(" + ")
            ) : (
              <NumberWithBase
                signed={signed}
                value={answer(result, signed)}
                base={result.outputBase}
                grouped={grouped}
              />
            )}
            {check.rounded ? " ≈ " : " = "}
            <NumberWithBase
              signed={signed}
              value={check.value}
              base={result.inputBase}
              grouped={grouped}
            />
          </p>
          <p className="text-sm text-muted-foreground">
            {check.extended
              ? "El ancho cambia, pero al extender el bit de signo se conserva el valor."
              : check.rounded
                ? "El redondeo limita la precisión al convertir de vuelta."
                : check.matches
                  ? `Al volver a ${getBaseName(result.inputBase).toLowerCase()} se recupera el valor de entrada.`
                  : "La conversión inversa difiere de la entrada."}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          El resultado supera el límite de la conversión inversa.
        </p>
      )}
    </div>
  );
}
