"use client";

import { ArrowUpRight, Copy, Dices, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { defaultConversion } from "@/components/conversion-state";
import { conversionSuffix } from "@/components/conversion-url";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { getBaseName, getBaseNumber } from "@/lib/base-conversions";

const initialValue = 45;
const weights = [128, 64, 32, 16, 8, 4, 2, 1];
const fields = ["decimal", "hexadecimal", "octal"] as const;
type Field = (typeof fields)[number];
type Draft = { base: Field; text: string };
const formats = {
  decimal: { digits: /^\d+$/, hint: "Usa los dígitos del 0 al 9." },
  hexadecimal: { digits: /^[0-9a-f]+$/i, hint: "Usa del 0 al 9 y de A a F." },
  octal: { digits: /^[0-7]+$/, hint: "Usa solo dígitos del 0 al 7." },
};

function format(value: number, base: Field) {
  return value
    .toString(getBaseNumber(base))
    .toUpperCase()
    .padStart(base === "hexadecimal" ? 2 : 1, "0");
}

function parseDraft({ base, text }: Draft) {
  if (!text) return { value: null, error: "" };
  const { digits, hint } = formats[base];
  if (!digits.test(text)) return { value: null, error: hint };
  const number = Number.parseInt(text, getBaseNumber(base));
  if (number > 255)
    return { value: null, error: `En 8 bits caben valores de 0 a ${format(255, base)}.` };
  return { value: number, error: "" };
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`Copiaste ${text}`);
  } catch {
    toast.error(`Copia el valor manualmente: ${text}`);
  }
}

// The two glyphs use the same proportions at every key size.
function Digit({ on }: { on: boolean }) {
  return (
    <svg aria-hidden="true" className="bx-digit" viewBox="0 0 80 104" fill="currentColor">
      {on ? (
        <path d="M9 23 42 2h19v100H39V28L9 46Z" />
      ) : (
        <path
          fillRule="evenodd"
          d="M40 0C14 0 1 20 1 52s13 52 39 52 39-20 39-52S66 0 40 0Zm0 19c12 0 17 11 17 33s-5 33-17 33-17-11-17-33 5-33 17-33Z"
        />
      )}
    </svg>
  );
}

function Signal({ binary }: { binary: string }) {
  const points = Array.from(binary, (bit, i) => {
    const y = bit === "1" ? 2 : 26;
    return (i ? `V${y}` : `M0 ${y}`) + `H${(i + 1) * 100}`;
  }).join("");
  return (
    <svg
      aria-hidden="true"
      className="bx-signal"
      viewBox="0 0 800 28"
      preserveAspectRatio="none"
      fill="none"
    >
      <path d={points} vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function HomeRegister() {
  // A slow script download must not leave an edited field beside the server's example.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [value, setValue] = useState(initialValue);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [source, setSource] = useState<Field | "binary">("binary");
  const keys = useRef<Array<HTMLButtonElement | null>>([]);
  const { value: number, error } = draft ? parseDraft(draft) : { value, error: "" };
  const binary = number === null ? "" : number.toString(2).padStart(8, "0");
  const addends = weights.filter((weight) => (number ?? 0) & weight);
  const target = source === "binary" ? "decimal" : "binary";
  const input = draft?.text ?? (source === "binary" ? binary : format(value, source));
  const suffix = conversionSuffix(defaultConversion(source, target, input));

  function update(next: number) {
    setDraft(null);
    setSource("binary");
    setValue(next);
  }

  function edit(base: Field, text: string) {
    const next = { base, text: text.trim().toUpperCase() };
    setSource(base);
    setDraft(next);
  }

  function commit() {
    if (number === null) return;
    setValue(number);
    setDraft(null);
  }

  function keyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key === "0" || key === "1") {
      const bit = weights[index];
      update(key === "1" ? (number ?? 0) | bit : (number ?? 0) & ~bit);
      keys.current[index + 1]?.focus();
    } else if (key === "ArrowLeft" || key === "ArrowRight") {
      keys.current[index + (key === "ArrowLeft" ? -1 : 1)]?.focus();
    } else if (key === "Home" || key === "End") {
      keys.current[key === "Home" ? 0 : weights.length - 1]?.focus();
    } else return;
    event.preventDefault();
  }

  return (
    <section aria-label="Registro de 8 bits" className="bx-byte" aria-busy={!ready}>
      <div className="bx-byte-heading">
        <div>
          <h1>Calculadora binaria</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Cambia un bit o escribe un número del 0 al 255.{" "}
            <Link className="bx-help-link" href="/aprender/bits">
              Aprende desde cero
            </Link>
          </p>
        </div>
        <div
          className="bx-byte-actions"
          inert={!ready}
          role="group"
          aria-label="Acciones del registro"
        >
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Número al azar"
            title="Número al azar"
            onClick={() => update(((number ?? value) + 1 + Math.floor(Math.random() * 255)) % 256)}
          >
            <Dices aria-hidden />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Restablecer el ejemplo"
            title="Restablecer el ejemplo"
            onClick={() => update(initialValue)}
          >
            <RotateCcw aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!ready || number === null}
            onClick={() => copy(binary)}
          >
            <Copy aria-hidden />
            Copiar bits
          </Button>
        </div>
      </div>
      <div
        className="bx-keys"
        inert={!ready}
        role="group"
        aria-label="Bits del número sin signo"
        onPaste={(event) => {
          const word = event.clipboardData.getData("text").replace(/\s/g, "");
          if (/^[01]{1,8}$/.test(word)) {
            event.preventDefault();
            update(Number.parseInt(word, 2));
          }
        }}
      >
        {weights.map((weight, index) => {
          const active = Boolean((number ?? 0) & weight);
          return (
            <Toggle
              key={weight}
              ref={(element) => {
                keys.current[index] = element;
              }}
              onKeyDown={(event) => keyDown(event, index)}
              pressed={active}
              aria-label={`Bit con valor ${weight}, ${number === null ? "sin valor" : active ? 1 : 0}`}
              title={`${active ? "Restar" : "Sumar"} ${weight}`}
              onPressedChange={() => update((number ?? 0) ^ weight)}
              className="bx-key"
            >
              {number === null ? <span aria-hidden>—</span> : <Digit on={active} />}
              <span aria-hidden>{weight}</span>
            </Toggle>
          );
        })}
      </div>
      <Signal binary={binary} />
      <div className="bx-explain">
        {number === null ? (
          error ? (
            <p role="alert" id="register-error" className="text-destructive">
              {error}
            </p>
          ) : (
            <span>Escribe un número o activa un bit para empezar.</span>
          )
        ) : (
          <>
            <span>
              {number === 0
                ? "Todos los bits están en 0."
                : "Cada 1 suma el valor que tiene debajo."}
            </span>
            <span className="font-mono text-signal">
              {addends.length > 1 ? addends.join(" + ") + " = " : ""}
              {number}
            </span>
          </>
        )}
      </div>
      <div className="bx-bases">
        {fields.map((base) => {
          const editing = draft?.base === base;
          const invalid = editing && Boolean(error);
          const display = editing ? draft.text : number === null ? "" : format(number, base);
          const label = getBaseName(base);
          const id = `register-${base}`;
          return (
            <div key={base} className="min-w-0">
              <label htmlFor={id}>{label}</label>
              <div className="bx-base-value">
                <Input
                  id={id}
                  value={display}
                  readOnly={!ready}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="characters"
                  inputMode={base === "hexadecimal" ? "text" : "numeric"}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? "register-error" : undefined}
                  onFocus={(event) => event.currentTarget.select()}
                  onMouseDown={(event) => {
                    if (event.button !== 0 || event.currentTarget === document.activeElement)
                      return;
                    // WebKit places the caret after click, overriding the selection made on focus.
                    event.preventDefault();
                    event.currentTarget.focus();
                  }}
                  onChange={(event) => edit(base, event.target.value)}
                  onBlur={commit}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setDraft(null);
                    if (event.key === "Enter" && !error) event.currentTarget.blur();
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={!ready || number === null}
                  title={`Copiar en ${label.toLowerCase()}`}
                  aria-label={`Copiar en ${label.toLowerCase()}`}
                  onClick={() => number !== null && copy(format(number, base))}
                >
                  <Copy aria-hidden />
                </Button>
              </div>
            </div>
          );
        })}
        <Button asChild size="lg" className="bx-show-work">
          <Link href={`/conversiones?${suffix.slice(1)}`} prefetch={false}>
            {number === null ? "Abrir conversor" : "Ver el cálculo"} <ArrowUpRight aria-hidden />
          </Link>
        </Button>
      </div>
      <noscript>
        Activa JavaScript para cambiar el número. Las guías y los ejemplos se pueden leer sin
        JavaScript.
      </noscript>
      <span role="status" className="sr-only">
        {number !== null &&
          `${binary} en binario equivale a ${number} en decimal, ${format(number, "hexadecimal")} en hexadecimal y ${format(number, "octal")} en octal.`}
      </span>
    </section>
  );
}
