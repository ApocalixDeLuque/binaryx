"use client";

import { ArrowLeftRight, Copy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { observeOverflow } from "@/components/results/scroll-region";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  convertRadixLines,
  MAX_RADIX_LENGTH,
  MAX_RADIX_LINES,
  MAX_RADIX_PLACES,
  RADIX_DIGITS,
  type RadixOptions,
  type RadixResult,
} from "@/lib/radix";

const bases = Array.from({ length: RADIX_DIGITS.length - 1 }, (_, index) => index + 2);
const places = [0, 1, 2, 3, 4, 5, 6, 8, 12, 16, 24, 32, 48, MAX_RADIX_PLACES];
const modes = {
  period: "Mostrar período",
  round: "Redondear",
  truncate: "Truncar",
};
const hints = {
  period: "Si el período no cabe o faltan cifras, se trunca el resultado.",
  round: "Se elige el valor más cercano. Los empates se alejan de cero.",
  truncate: "Se descartan las cifras que exceden el límite, siempre hacia cero.",
};
const kinds = {
  exact: "Exacto",
  repeating: "Periódico exacto",
  rounded: "Redondeado",
  truncated: "Truncado",
};
const examples = [
  { from: 3, to: 10, input: "102" },
  { from: 3, to: 10, input: "0.1" },
  { from: 36, to: 10, input: "Z" },
];

function BaseSelect({
  label,
  base,
  onChange,
}: {
  label: string;
  base: number;
  onChange: (base: number) => void;
}) {
  return (
    <Select value={String(base)} onValueChange={(value) => onChange(Number(value))}>
      <SelectTrigger aria-label={label} className="w-32">
        <SelectValue>Base {base}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-[min(20rem,var(--radix-select-content-available-height))]">
        {bases.map((number) => (
          <SelectItem key={number} value={String(number)} textValue={String(number)}>
            Base {number}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Copiado al portapapeles.");
  } catch {
    toast.error("No se pudo copiar. Selecciona el resultado y cópialo manualmente.");
  }
}

function precision(row: Exclude<RadixResult, { error: string }>) {
  return row.periodic && row.kind !== "repeating"
    ? `${kinds[row.kind]} · El valor exacto es periódico`
    : kinds[row.kind];
}

function BatchResults({ rows }: { rows: RadixResult[] }) {
  return (
    <div
      className="max-h-72 min-w-0 overflow-y-auto rounded-lg bg-muted px-3 text-sm"
      ref={observeOverflow}
    >
      <ol aria-label="Resultados por línea" className="divide-y">
        {rows.map((row, index) => (
          <li key={index} className="flex items-center justify-between gap-2 py-2">
            <div className="min-w-0">
              <p className="text-muted-foreground">
                Línea {index + 1}
                {"value" in row && ` · ${precision(row)}`}
              </p>
              {"error" in row ? (
                <p className="text-destructive">{row.error}</p>
              ) : (
                <p className="font-mono text-lg wrap-anywhere text-signal select-all">
                  {row.value}
                </p>
              )}
            </div>
            {"value" in row && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Copiar línea ${index + 1}`}
                onClick={() => copy(row.value)}
              >
                <Copy aria-hidden />
              </Button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function RadixConverter() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const field = useRef<HTMLTextAreaElement>(null);
  const [from, setFrom] = useState(3);
  const [to, setTo] = useState(10);
  const [input, setInput] = useState("102");
  const [limit, setLimit] = useState(16);
  const [mode, setMode] = useState<RadixOptions["mode"]>("period");
  const { error, rows } = convertRadixLines(input, { from, to, places: limit, mode });
  const batch = rows.length > 1;
  const invalid = rows.filter((row) => "error" in row);
  const message =
    error ||
    (invalid.length
      ? batch
        ? `Revisa las líneas con error (${invalid.length}) antes de copiar la lista.`
        : invalid[0].error
      : "");
  const output = message ? "" : rows.map((row) => ("value" in row ? row.value : "")).join("\n");
  const approximate = rows.some(
    (row) => "value" in row && (row.kind === "rounded" || row.kind === "truncated"),
  );
  const tooLong = rows.some((row) => "value" in row && row.value.length > MAX_RADIX_LENGTH);
  const single = !batch && rows[0] && "value" in rows[0] ? rows[0] : null;

  function swap() {
    setFrom(to);
    setTo(from);
    setInput(output);
  }

  return (
    <div className="rounded-xl border bg-card" aria-busy={!ready}>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3 p-4 pb-7 md:pr-8 md:pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="radix-input" className="text-base">
              Entrada
            </Label>
            <BaseSelect label="Base de entrada" base={from} onChange={setFrom} />
          </div>
          <Textarea
            ref={field}
            id="radix-input"
            readOnly={!ready}
            rows={1}
            value={input}
            onChange={(event) => setInput(event.currentTarget.value)}
            aria-invalid={Boolean(message)}
            aria-describedby="radix-hint radix-error"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Un número por línea"
            className="max-h-72 min-h-16 min-w-0 resize-y font-mono text-2xl break-all placeholder:text-base"
          />
          <p id="radix-hint" className="text-sm text-muted-foreground">
            Dígitos válidos{" "}
            <span className="font-mono wrap-anywhere text-foreground">
              {RADIX_DIGITS.slice(0, from)}
            </span>
          </p>
          <p id="radix-error" role="alert" className="text-sm text-destructive empty:hidden">
            {message}
          </p>
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 hidden text-sm text-muted-foreground sm:inline">Ejemplos</span>
            {examples.map((example) => (
              <Button
                key={example.input}
                variant="ghost"
                type="button"
                className="min-w-10 gap-1 px-2 text-sm underline underline-offset-4 max-w-full min-h-11 h-auto whitespace-normal"
                aria-label={`Usar ejemplo ${example.input} en base ${example.from}`}
                onClick={() => {
                  setInput(example.input);
                  setFrom(example.from);
                  setTo(example.to);
                  setLimit(16);
                  setMode("period");
                  field.current?.focus();
                }}
              >
                <span className="font-mono">{example.input}</span> en base {example.from}
              </Button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Limpiar entrada"
              title="Limpiar entrada"
              className="ml-auto"
              disabled={!input}
              onClick={() => {
                setInput("");
                field.current?.focus();
              }}
            >
              <X aria-hidden />
            </Button>
          </div>
        </div>
        <div className="relative h-px bg-border md:h-auto">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Intercambiar bases"
            title="Intercambiar bases"
            className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
            disabled={Boolean(message) || approximate || tooLong}
            onClick={swap}
          >
            <ArrowLeftRight className="size-5 rotate-90 md:rotate-0" aria-hidden />
          </Button>
        </div>
        <div className="min-w-0 space-y-3 p-4 pt-7 md:pt-4 md:pl-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="radix-output" className="text-base">
              Resultado
            </Label>
            <BaseSelect label="Base de salida" base={to} onChange={setTo} />
          </div>
          <output
            htmlFor="radix-input"
            id="radix-output"
            aria-live="polite"
            ref={batch ? undefined : observeOverflow}
            className={
              batch
                ? "block text-sm text-muted-foreground"
                : "block max-h-72 min-h-16 overflow-y-auto rounded-lg bg-muted px-3 py-2 font-mono text-3xl wrap-anywhere text-signal select-all"
            }
          >
            <span className="block">
              {batch
                ? `${rows.length - invalid.length} de ${rows.length} líneas válidas`
                : output || "—"}
            </span>
          </output>
          {batch && <BatchResults rows={rows} />}
          <p className="text-sm text-muted-foreground">
            Dígitos de salida{" "}
            <span className="font-mono wrap-anywhere text-foreground">
              {RADIX_DIGITS.slice(0, to)}
            </span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm">{single && precision(single)}</span>
            <Button
              className="min-h-11 h-auto max-w-full whitespace-normal"
              type="button"
              disabled={!output}
              onClick={() => copy(output)}
            >
              <Copy aria-hidden />
              {batch ? "Copiar lista" : "Copiar resultado"}
            </Button>
          </div>
          {(approximate || tooLong) && (
            <p className="text-sm text-muted-foreground">
              Solo se pueden intercambiar resultados exactos de hasta {MAX_RADIX_LENGTH} caracteres
              por línea.
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t bg-muted/50 px-4 py-3">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <Label htmlFor="radix-places">Máximo de cifras fraccionarias</Label>
          <Select value={String(limit)} onValueChange={(value) => setLimit(Number(value))}>
            <SelectTrigger id="radix-places">
              <SelectValue>{limit}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {places.map((number) => (
                <SelectItem key={number} value={String(number)}>
                  {number}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <Label htmlFor="radix-mode">Fracciones</Label>
          <Select
            value={mode}
            onValueChange={(value) => {
              if (value === "period" || value === "round" || value === "truncate") setMode(value);
            }}
          >
            <SelectTrigger
              id="radix-mode"
              className="w-44 max-w-full min-h-11 data-[size=default]:h-auto"
            >
              <SelectValue>{modes[mode]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(modes).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="min-w-0 text-sm text-muted-foreground sm:min-w-56 sm:flex-1">{hints[mode]}</p>
      </div>
      <p className="border-t px-4 py-3 text-sm text-muted-foreground">
        Hasta {MAX_RADIX_LINES} líneas de {MAX_RADIX_LENGTH} caracteres cada una. Se aceptan
        minúsculas. Las letras representan valores consecutivos desde A = 10 hasta Z = 35.
      </p>
    </div>
  );
}
