"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalculatorHelp, CalculatorIntro, LessonLink } from "@/components/calculator-help";
import { CalculatorWithQuery } from "@/components/calculator-with-query";
import { CopyLink } from "@/components/conversion-copy";
import { ConversionResultsPanel } from "@/components/conversion-results-panel";
import {
  answer,
  calculateConversion,
  conversionQuery,
  defaultConversion,
  examples,
  swapConversion,
  type ConversionState,
} from "@/components/conversion-state";
import { conversionSuffix, readConversionUrl } from "@/components/conversion-url";
import { InputResultsPanel } from "@/components/input-results-panel";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getBaseName, type BaseType } from "@/lib/base-conversions";

interface ConversionPanelProps {
  initialFrom?: BaseType;
  initialTo?: BaseType;
  initialInput?: string;
}

function evaluate(state: ConversionState) {
  const calculation = calculateConversion(state);
  const { result } = calculation;
  const signed = Boolean(state.signed && result?.canUseTwosComplement);
  const canChooseWidth =
    state.from === "decimal" &&
    state.to === "binary" &&
    !state.input.includes(".") &&
    (signed || (result ? !result.isNegative : !state.input.trim().startsWith("-")));
  const normalized = { ...state, signed, bits: canChooseWidth ? state.bits : undefined };
  return {
    state: normalized,
    ...(normalized.bits === state.bits ? calculation : calculateConversion(normalized)),
    canChooseWidth,
  };
}

function useConversion(defaults: ConversionState, query: string) {
  const router = useRouter();
  const [view, setView] = useState(() =>
    evaluate(readConversionUrl({ search: query, hash: "" }, defaults)),
  );
  const location = useRef<string | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<ConversionState | undefined>(undefined);

  const read = useCallback(() => {
    if (location.current === window.location.href) return;
    window.clearTimeout(timer.current);
    pending.current = undefined;
    location.current = window.location.href;
    setView(evaluate(readConversionUrl(window.location, defaults)));
  }, [defaults]);

  const write = useCallback(
    (state: ConversionState, push = false) => {
      const { pathname, search, hash } = window.location;
      const suffix = conversionSuffix(state, defaults, hash);
      if (search + hash !== suffix) {
        const url = pathname + suffix;
        if (push) window.history.pushState(null, "", url);
        else window.history.replaceState(null, "", url);
      }
      location.current = window.location.href;
    },
    [defaults],
  );

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    if (pending.current && location.current === window.location.href) write(pending.current);
    pending.current = undefined;
  }, [write]);

  // Hydrate the server markup first, then restore fragment input before the first client paint.
  useLayoutEffect(read, [read, query]);

  useEffect(() => {
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", read);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", read);
      window.removeEventListener("pagehide", flush);
    };
  }, [read, flush]);

  function change(state: ConversionState, mode: "edit" | "push" | "replace" = "replace") {
    const next = evaluate(state);
    if (mode === "push") flush();
    if (
      window.location.pathname.startsWith("/conversiones/") &&
      (state.from !== defaults.from || state.to !== defaults.to)
    ) {
      router.push(`/conversiones?${conversionSuffix(next.state).slice(1)}`, { scroll: false });
      return;
    }
    setView(next);
    window.clearTimeout(timer.current);
    pending.current = undefined;
    if (mode === "edit" && state.input) {
      pending.current = next.state;
      timer.current = window.setTimeout(flush, 300);
    } else {
      write(next.state, mode === "push");
    }
  }

  return { ...view, change, flush };
}

function WidthField({ bits, onChange }: { bits?: number; onChange: (bits?: number) => void }) {
  const id = useId();
  const widths = [8, 16, 32, 64, 128];
  if (bits && !widths.includes(bits)) widths.push(bits);
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id}>Ancho</Label>
      <Select
        name="bits"
        value={String(bits ?? "auto")}
        onValueChange={(value) => onChange(value === "auto" ? undefined : Number(value))}
      >
        <SelectTrigger id={id} className="min-w-28 px-2 shadow-none">
          <SelectValue>{bits ? `${bits} bits` : "Automático"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="auto" className="min-h-11">
            Automático
          </SelectItem>
          {widths.map((width) => (
            <SelectItem key={width} value={String(width)} className="min-h-11">
              {width} bits
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const groupingHelp = {
  binary: "Los espacios separan grupos de cuatro bits.",
  decimal: "Las comas separan los millares y el punto marca la parte decimal.",
  octal: "Los espacios separan grupos de tres cifras octales.",
  hexadecimal: "Los espacios separan pares de cifras hexadecimales.",
} satisfies Record<BaseType, string>;

function ConversionIntro({ from, hasResult }: { from: BaseType; hasResult: boolean }) {
  const source = getBaseName(from).toLowerCase();
  const hint = hasResult
    ? `Cambia una cifra en ${source} y compara los pasos.`
    : `Prueba con ${examples[from][0]} en ${source} o elige otro ejemplo.`;
  return (
    <CalculatorIntro hint={hint}>
      <CalculatorHelp title="¿Qué es una base?">
        <p>
          La base indica cuántos símbolos puedes usar. En decimal hay diez, del 0 al 9. En binario
          solo hay dos, 0 y 1. Cada cifra binaria se llama <strong>bit</strong>.
        </p>
        <p>
          En octal usas las cifras del 0 al 7. En hexadecimal usas del 0 al 9 y las letras A a F
          para los valores del 10 al 15.
        </p>
        <p>El subíndice indica la base. Por ejemplo, 10₂ vale 2 en decimal.</p>
        <LessonLink href="/aprender/bases">Cómo contar en cada base</LessonLink>
      </CalculatorHelp>
    </CalculatorIntro>
  );
}

export function ConversionPanel({
  initialFrom,
  initialTo,
  initialInput,
}: ConversionPanelProps = {}) {
  const defaults = useMemo(
    () => defaultConversion(initialFrom, initialTo, initialInput),
    [initialFrom, initialTo, initialInput],
  );
  return (
    <CalculatorWithQuery key={conversionQuery(defaults)}>
      {(params) => <Workspace defaults={defaults} query={params.toString()} />}
    </CalculatorWithQuery>
  );
}

function Workspace({ defaults, query }: { defaults: ConversionState; query: string }) {
  const { state, result, error, canChooseWidth, change, flush } = useConversion(defaults, query);
  const { from, to, input, grouped, signed, bits } = state;
  const groupingId = useId();
  const signedId = useId();
  const sharePath = "/conversiones" + conversionSuffix(state);
  const explicitMinus =
    input.trim().startsWith("-") &&
    to === "decimal" &&
    (from === "binary" || from === "hexadecimal");

  function chooseBases(from: BaseType, to: BaseType) {
    change({ ...defaultConversion(from, to, input), grouped }, "push");
  }

  return (
    <div className="min-w-0">
      <ConversionIntro from={from} hasResult={Boolean(result)} />
      <section aria-label="Conversor de bases" className="rounded-xl border bg-card">
        <InputResultsPanel
          input={input}
          fromBase={from}
          toBase={to}
          grouped={grouped}
          signed={signed}
          result={result}
          error={error}
          manualNegativeWarning={
            explicitMinus && result
              ? "El signo menos ya indica un valor negativo. No se aplica el complemento a dos."
              : ""
          }
          onInputChange={(input) => change({ ...state, input }, "edit")}
          onExample={(input) => change({ ...state, input, signed: false }, "push")}
          onConvert={flush}
          onCopyResult={() => navigator.clipboard.writeText(result ? answer(result, signed) : "")}
          onClearAll={() => change({ ...defaults, input: "" })}
          onFromBaseChange={(base) => chooseBases(base, to)}
          onToBaseChange={(base) => chooseBases(from, base)}
          onSwapBases={() => change(swapConversion(state, result), "push")}
        />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-b-xl border-t bg-muted/50 px-4 py-2 sm:gap-x-5 sm:px-5">
          <Label htmlFor={groupingId} className="min-h-11 cursor-pointer">
            <Switch
              id={groupingId}
              checked={grouped}
              onCheckedChange={(grouped) => change({ ...state, grouped })}
            />
            Agrupar dígitos
          </Label>
          {result?.canUseTwosComplement && (
            <Label htmlFor={signedId} className="min-h-11 cursor-pointer">
              <Switch
                id={signedId}
                checked={signed}
                onCheckedChange={(signed) => change({ ...state, signed })}
              />
              Complemento a dos (C2)
            </Label>
          )}
          {canChooseWidth && (
            <WidthField bits={bits} onChange={(bits) => change({ ...state, bits })} />
          )}
          <CalculatorHelp title="¿Cómo se lee?">
            <p>
              <strong>Agrupar dígitos</strong> solo cambia la presentación. {groupingHelp[to]}
            </p>
            {canChooseWidth && (
              <p>
                El <strong>ancho</strong> es la cantidad de bits. Automático usa al menos 8 bits y
                añade más si hacen falta. Para ampliar el ancho, completa a la izquierda con
                {signed ? " unos si el número es negativo en C2." : " ceros en números sin signo."}
              </p>
            )}
            {input.includes(".") ? (
              <LessonLink href="/aprender/fracciones">Cifras después del punto</LessonLink>
            ) : (from === "decimal" || to === "decimal") && from !== "octal" && to !== "octal" ? (
              <>
                <p>
                  El <strong>complemento a dos (C2 o A2)</strong> permite representar negativos. En
                  8 bits, el rango va de −128 a 127. Por ejemplo, 1111 1111 vale 255 sin signo y −1
                  en C2.
                  {!result?.canUseTwosComplement &&
                    ` Prueba con ${from === "decimal" ? "-13" : from === "binary" ? "11111111" : "FF"} para ver la opción C2.`}
                </p>
                <LessonLink href="/aprender/numeros-con-signo">Números con signo</LessonLink>
              </>
            ) : (
              <LessonLink href="/aprender/octal-y-hexadecimal">Grupos de bits y cifras</LessonLink>
            )}
          </CalculatorHelp>
          <CopyLink key={sharePath} path={sharePath} disabled={!result} />
        </div>
      </section>
      {result && <ConversionResultsPanel result={result} signed={signed} grouped={grouped} />}
    </div>
  );
}
