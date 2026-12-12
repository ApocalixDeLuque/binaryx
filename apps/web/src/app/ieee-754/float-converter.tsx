"use client";

import { Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  convertFloat,
  inputLimit,
  type FloatInput,
  type FloatResult,
  type Precision,
} from "@/lib/ieee-754";

const labels = { decimal: "Decimal", hex: "Hexadecimal", bits: "Bits" };
const examples = ["−13.25", "0.1", "−0", "Subnormal", "∞", "NaN"];
const classifications = {
  normal: "Normal",
  subnormal: "Subnormal",
  zero: "Cero",
  infinity: "Infinito",
  nan: "NaN",
};
const precisionNotes = {
  exact: "Representación exacta.",
  rounded: "Redondeo al valor más cercano.",
  overflow: "Desbordamiento. El valor se redondeó a infinito.",
  underflow: "La magnitud es demasiado pequeña y se redondeó a cero.",
};

async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Valor copiado al portapapeles.");
  } catch {
    toast.error("No se pudo copiar. Selecciona el valor y cópialo manualmente.");
  }
}

function explanation(result: FloatResult) {
  const { classification, exponent, storedExponent, bias, sign } = result;
  switch (classification) {
    case "zero":
      return `El exponente y la fracción son cero. El signo distingue el cero ${sign === "1" ? "negativo (−0)" : "positivo (+0)"}.`;
    case "infinity":
      return `Todos los bits del exponente son 1 y la fracción es cero. El infinito es ${sign === "1" ? "negativo" : "positivo"}.`;
    case "nan":
      return "Todos los bits del exponente son 1 y la fracción es distinta de cero. NaN indica que el resultado no es un número. Escribe los bits o el hexadecimal para conservar un patrón NaN específico.";
    case "subnormal":
      return `El exponente guardado es 0 y la fracción es distinta de cero. Se usa 1 − ${bias} = ${exponent} como exponente y un 0 implícito antes del punto.`;
    case "normal":
      return `Resta el sesgo al exponente guardado. El exponente real es ${storedExponent} − ${bias} = ${exponent}. La fracción lleva un 1 implícito antes del punto.`;
    default: {
      const exhaustive: never = classification;
      return exhaustive;
    }
  }
}

function StoredValue({ result }: { result: FloatResult }) {
  const { sign, exponentBits, fractionBits, decimal, exact, bias, rounding, classification } =
    result;
  const long = exact !== null && exact.length > 64;
  const fields = [
    { label: "Signo", bits: sign, color: "bg-warning text-warning-foreground" },
    { label: "Exponente", bits: exponentBits, color: "bg-positive text-signal" },
    { label: "Fracción", bits: fractionBits, color: "bg-muted text-foreground" },
  ];
  return (
    <section aria-labelledby="stored" className="min-w-0 border-t p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 id="stored" className="bx-section-title">
          Valor almacenado
        </h2>
        <p className="text-sm text-muted-foreground">Sesgo del exponente de {bias}</p>
      </div>
      <div role="status" aria-atomic="true" className="mt-2">
        <p className="font-mono text-lg font-medium wrap-anywhere text-signal select-all sm:text-xl">
          {long ? "≈ " + decimal : (exact ?? decimal)}
        </p>
        <p className="mt-1 text-sm">
          <strong className="font-semibold">{classifications[classification]}</strong>
          {rounding && (
            <span className="ml-2 text-muted-foreground">{precisionNotes[rounding]}</span>
          )}
        </p>
      </div>
      {long && (
        <Accordion type="single" collapsible>
          <AccordionItem value="exact">
            <AccordionTrigger className="py-2 text-sm">Ver decimal exacto</AccordionTrigger>
            <AccordionContent>
              <p className="font-mono wrap-anywhere select-all">{exact}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => copy(exact)}
              >
                <Copy aria-hidden /> Copiar decimal exacto
              </Button>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}
      <dl className="mt-4 grid grid-cols-1 @min-[17rem]:grid-cols-[auto_minmax(0,1fr)] gap-1 @min-[38rem]:grid-cols-[auto_auto_minmax(0,1fr)]">
        {fields.map(({ label, bits, color }, index) => (
          <div
            key={label}
            className={`min-w-0 rounded-lg px-3 py-2.5 ${color} ${index === 2 ? "col-span-full @min-[38rem]:col-auto" : ""}`}
          >
            <dt className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
              {label}{" "}
              <span className="text-xs">
                {bits.length} {bits.length === 1 ? "bit" : "bits"}
              </span>
            </dt>
            <dd className="mt-1 font-mono text-base font-medium break-all select-all">{bits}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-relaxed">{explanation(result)}</p>
    </section>
  );
}

export function FloatConverter() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [width, setWidth] = useState<Precision>(32);
  const [input, setInput] = useState<FloatInput | "subnormal">({
    field: "decimal",
    text: "-13.25",
  });
  const draft: FloatInput =
    input === "subnormal" ? { field: "hex", text: "1".padStart(width / 4, "0") } : input;
  const { result, error } = convertFloat(draft, width);

  return (
    <div className="min-w-0 rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b p-4 sm:px-5">
        <div role="group" aria-label="Precisión" className="flex flex-wrap gap-2">
          {([32, 64] as const).map((size) => (
            <Button
              key={size}
              type="button"
              disabled={!ready}
              variant={size === width ? "default" : "outline"}
              className="px-3"
              aria-pressed={size === width}
              onClick={() => setWidth(size)}
            >
              {size === 32 ? "Simple" : "Doble"} · {size} bits
            </Button>
          ))}
        </div>
        <div role="group" aria-label="Ejemplos" className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-sm text-muted-foreground">Ejemplos</span>
          {examples.map((example) => (
            <Button
              key={example}
              type="button"
              variant="ghost"
              size="sm"
              disabled={!ready}
              className="min-w-10 px-2 text-signal"
              onClick={() =>
                setInput(
                  example === "Subnormal"
                    ? "subnormal"
                    : { field: "decimal", text: example.replace("−", "-") },
                )
              }
            >
              {example}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid min-w-0 gap-x-5 gap-y-3 p-4 @min-[36rem]:grid-cols-2 sm:p-5">
        {(["decimal", "hex", "bits"] as const).map((field) => {
          const selected = field === draft.field;
          const value = selected ? draft.text : (result?.[field] ?? "");
          const id = "float-" + field;
          const props = {
            id,
            value,
            readOnly: !ready,
            autoComplete: "off",
            spellCheck: false,
            "aria-invalid": selected && !!error,
            "aria-describedby": selected && error ? "float-error" : "float-help",
          };
          return (
            <div key={field} className={field === "bits" ? "col-span-full min-w-0" : "min-w-0"}>
              <Label htmlFor={id} className="mb-2">
                {labels[field]}
              </Label>
              <div className="flex min-w-0 flex-col items-start gap-1 @min-[16rem]:flex-row">
                {field === "bits" ? (
                  <Textarea
                    {...props}
                    rows={1}
                    className={`min-w-0 @min-[16rem]:flex-1 resize-y font-mono leading-6 break-all ${width === 32 ? "min-h-17 sm:min-h-11" : "min-h-29 sm:min-h-17 lg:min-h-11"}`}
                    onChange={(event) => setInput({ field, text: event.target.value })}
                  />
                ) : (
                  <Input
                    {...props}
                    className="font-mono @max-[16rem]:px-1"
                    onChange={(event) => setInput({ field, text: event.target.value })}
                  />
                )}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={!ready || !result}
                  aria-label={`Copiar ${labels[field].toLowerCase()}`}
                  title={`Copiar ${labels[field].toLowerCase()}`}
                  onClick={() => copy(value)}
                >
                  <Copy aria-hidden />
                </Button>
              </div>
            </div>
          );
        })}
        {error && (
          <p id="float-error" role="alert" className="col-span-full text-sm text-destructive">
            {error}
          </p>
        )}
        <p id="float-help" className="col-span-full text-sm leading-relaxed text-muted-foreground">
          Usa punto o coma decimal, por ejemplo 1,5e−3. Para un patrón, escribe {width} bits o{" "}
          {width / 4} dígitos hexadecimales, primero el más significativo. Se admiten espacios y los
          prefijos 0b y 0x. Máximo {inputLimit} caracteres.
          {input !== "subnormal" &&
            draft.field !== "decimal" &&
            " Al cambiar la precisión se conserva el patrón escrito, sin añadir ni quitar dígitos."}
        </p>
      </div>
      {result && <StoredValue result={result} />}
    </div>
  );
}
