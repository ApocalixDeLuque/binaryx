"use client";

import { useId, useState } from "react";
import { LessonLink } from "@/components/calculator-help";
import { answer } from "@/components/conversion-state";
import { NumberWithBase } from "@/components/formatted-number";
import { Bits, ByteOrder, Flags } from "@/components/results/representation";
import { ConversionSteps } from "@/components/results/steps";
import { Verification } from "@/components/results/verification";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ConversionResult } from "@/lib/base-conversions";

interface ConversionResultsPanelProps {
  result: ConversionResult;
  showFlags?: boolean;
  showSignedTwosComplement?: boolean;
  signed?: boolean;
  grouped?: boolean;
}

function MethodLesson({ result, signed }: { result: ConversionResult; signed: boolean }) {
  if (signed) {
    return <LessonLink href="/aprender/numeros-con-signo">Cómo interpretar el signo</LessonLink>;
  }
  if (result.hasFractionalPart) {
    return <LessonLink href="/aprender/fracciones">Cómo convertir fracciones</LessonLink>;
  }
  if (
    result.inputBase === "octal" ||
    result.outputBase === "octal" ||
    result.inputBase === "hexadecimal" ||
    result.outputBase === "hexadecimal"
  ) {
    return <LessonLink href="/aprender/octal-y-hexadecimal">Octal y hexadecimal</LessonLink>;
  }
  return <LessonLink href="/aprender/conversiones">Cómo convertir a mano</LessonLink>;
}

export function ConversionResultsPanel({
  result,
  showFlags = true,
  showSignedTwosComplement = true,
  signed: selected,
  grouped = true,
}: ConversionResultsPanelProps) {
  const id = useId();
  const [localSigned, setLocalSigned] = useState(false);
  const eligible = showSignedTwosComplement && result.canUseTwosComplement;
  const signed = Boolean(eligible && (selected ?? localSigned));
  const value = answer(result, signed);
  const negative = (signed && result.inputBase === "decimal" ? result.input : value).startsWith(
    "-",
  );
  const inputWidth =
    result.bitLengthWarning && result.inputBase === "binary"
      ? result.input.replace(/[^01]/g, "").length
      : undefined;
  return (
    <section aria-labelledby={id} className="mt-6 min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3">
        <h2 id={id} className="bx-section-title">
          Paso a paso
        </h2>
        <MethodLesson result={result} signed={signed} />
        {eligible && selected === undefined && (
          <Label className="min-h-11 cursor-pointer">
            <Switch checked={signed} onCheckedChange={setLocalSigned} />
            Complemento a dos (C2)
          </Label>
        )}
      </div>
      {result.bitLengthWarning && (inputWidth !== undefined || signed || !negative) && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-warning px-4 py-3 text-sm text-warning-foreground"
        >
          {inputWidth !== undefined
            ? `El ancho seleccionado no coincide con la entrada. La conversión usa ${inputWidth === 1 ? "1 bit" : inputWidth + " bits"}.`
            : `El ancho seleccionado es insuficiente. Se ajustó a ${value.length} bits para conservar el valor.`}
        </p>
      )}
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
        <div className="min-w-0">
          <ConversionSteps result={result} signed={signed} negative={negative} />
          <p className="mt-4 border-t pt-3 font-mono text-lg wrap-anywhere">
            <NumberWithBase
              signed={signed}
              value={result.input}
              base={result.inputBase}
              grouped={grouped}
            />
            {result.rounding ? " ≈ " : " = "}
            <NumberWithBase
              signed={signed}
              className="font-medium text-signal"
              value={value}
              base={result.outputBase}
              grouped={grouped}
            />
          </p>
        </div>
        <div className="min-w-0 space-y-4 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <Bits result={result} signed={signed} />
          {signed && <ByteOrder result={result} />}
          <Verification result={result} grouped={grouped} signed={signed} />
          {showFlags && <Flags result={result} signed={signed} negative={negative} />}
        </div>
      </div>
    </section>
  );
}
