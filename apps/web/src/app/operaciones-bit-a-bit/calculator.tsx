"use client";

import { Eraser, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  evaluateBitwise,
  formatWord,
  maskExample,
  secondInput,
  widths,
  type Base,
  type Operand,
  type Operation,
  type Width,
} from "@/lib/bitwise";
import { Result } from "./result";

const operations: Record<Operation, [string, string]> = {
  AND: ["AND", "AND da 1 solo cuando los dos bits de la columna son 1."],
  OR: ["OR", "OR da 1 cuando al menos uno de los dos bits es 1."],
  XOR: ["XOR", "XOR da 1 cuando los bits son distintos y 0 cuando coinciden."],
  NOT: ["NOT", "Invierte todos los bits de A, incluidos los ceros de la izquierda."],
  shl: [
    "Izquierda lógica",
    "Mueve los bits a la izquierda y rellena con ceros a la derecha. El desplazamiento aritmético a la izquierda da los mismos bits.",
  ],
  shr: ["Derecha lógica", "Mueve los bits a la derecha y rellena con ceros a la izquierda."],
  sar: [
    "Derecha aritmética",
    "Mueve los bits a la derecha y repite el bit de signo a la izquierda. Así un número negativo sigue siendo negativo.",
  ],
  rol: [
    "Rotar a la izquierda",
    "Cada bit que sale por la izquierda vuelve a entrar por la derecha.",
  ],
  ror: ["Rotar a la derecha", "Cada bit que sale por la derecha vuelve a entrar por la izquierda."],
};

const groups = [
  ["Lógica", ["AND", "OR", "XOR", "NOT"]],
  ["Desplazamientos", ["shl", "shr", "sar"]],
  ["Rotaciones", ["rol", "ror"]],
] as const;

const bases = { 10: "Decimal", 2: "Binario", 16: "Hexadecimal" };

function OperandField({
  name,
  operand,
  width,
  parsed,
  onChange,
  ready,
}: {
  name: "A" | "B";
  operand: Operand;
  width: Width;
  parsed: ReturnType<typeof evaluateBitwise>["first"];
  onChange: (next: Operand) => void;
  ready: boolean;
}) {
  const id = `bitwise-${name}`;
  const { value, error } = parsed;
  return (
    <div className="min-w-0">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-1">
        <Label htmlFor={id} className="leading-5">
          Operando {name}
        </Label>
        <Select
          value={String(operand.base)}
          onValueChange={(next) => {
            const base = Number(next) as Base;
            onChange({
              base,
              text: value === null ? operand.text : formatWord(value, base, width),
            });
          }}
        >
          <SelectTrigger
            size="sm"
            aria-label={`Base del operando ${name}`}
            className="border-transparent bg-transparent px-2 hover:bg-muted"
          >
            <SelectValue>{bases[operand.base]}</SelectValue>
          </SelectTrigger>
          <SelectContent align="end" collisionPadding={12}>
            {([10, 2, 16] as const).map((base) => (
              <SelectItem key={base} value={String(base)}>
                {bases[base]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Input
        id={id}
        readOnly={!ready}
        value={operand.text}
        inputMode={operand.base === 2 ? "numeric" : "text"}
        autoComplete="off"
        spellCheck={false}
        className={`h-12 font-mono ${operand.text.length > 16 ? "text-base" : "text-xl"}`}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange({ ...operand, text: event.target.value })}
      />
      {error && (
        <p
          role="alert"
          id={`${id}-error`}
          className="mt-1 text-sm text-destructive [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function BitwiseCalculator() {
  const [state, setState] = useState(maskExample);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const { width, operation, a, b, count } = state;
  const { first, other, result } = evaluateBitwise(state);
  const second = secondInput(operation);
  const hint =
    second === "b"
      ? "Escribe números válidos en A y en B."
      : second === "count"
        ? "Escribe un número en A y cuántas posiciones quieres moverlo."
        : "Escribe un número válido en A.";
  return (
    <div className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-2 border-b px-4 py-3 sm:px-5">
        <div className="min-w-0 flex-[1_1_12rem] sm:max-w-64">
          <Label htmlFor="bitwise-operation" className="mb-2">
            Operación
          </Label>
          <Select
            value={operation}
            onValueChange={(next) => setState({ ...state, operation: next as Operation })}
          >
            <SelectTrigger id="bitwise-operation" aria-label="Operación" className="w-full">
              <SelectValue>{operations[operation][0]}</SelectValue>
            </SelectTrigger>
            <SelectContent collisionPadding={12}>
              {groups.map(([title, options]) => (
                <SelectGroup key={title}>
                  <SelectLabel>{title}</SelectLabel>
                  {options.map((key) => (
                    <SelectItem key={key} value={key}>
                      {operations[key][0]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        <fieldset className="min-w-0 max-sm:grow">
          <legend className="mb-1.5 text-sm font-medium">Ancho en bits</legend>
          <div className="flex flex-wrap rounded-lg bg-muted p-0.5">
            {widths.map((bits) => (
              <Button
                key={bits}
                type="button"
                size="sm"
                variant={width === bits ? "default" : "ghost"}
                aria-label={`${bits} bits`}
                aria-pressed={width === bits}
                className="min-w-11 flex-1 rounded-md px-2 font-mono"
                onClick={() => setState({ ...state, width: bits })}
              >
                {bits}
              </Button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-1 max-sm:w-full max-sm:justify-between sm:ml-auto">
          <Button
            className="max-w-full min-h-10 h-auto whitespace-normal"
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setState(maskExample)}
          >
            <RotateCcw aria-hidden /> Ejemplo de máscara
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Limpiar operandos"
            onClick={() =>
              setState({ ...state, a: { ...a, text: "" }, b: { ...b, text: "" }, count: "" })
            }
          >
            <Eraser aria-hidden /> Limpiar
          </Button>
        </div>
      </div>
      <div className="px-4 pt-1 pb-4 sm:px-5">
        <div className={`grid gap-x-5 gap-y-1 ${second ? "sm:grid-cols-2" : ""}`}>
          <OperandField
            name="A"
            ready={ready}
            operand={a}
            parsed={first}
            width={width}
            onChange={(a) => setState({ ...state, a })}
          />
          {second === "b" && other && (
            <OperandField
              name="B"
              ready={ready}
              operand={b}
              parsed={other}
              width={width}
              onChange={(b) => setState({ ...state, b })}
            />
          )}
          {second === "count" && (
            <div className="min-w-0">
              <Label htmlFor="bitwise-count" className="mb-1 min-h-10 leading-5">
                Posiciones en decimal
              </Label>
              <Input
                id="bitwise-count"
                readOnly={!ready}
                inputMode="numeric"
                autoComplete="off"
                className="h-12 font-mono text-xl"
                value={count}
                aria-invalid={!!other?.error}
                aria-describedby={other?.error ? "bitwise-count-error" : undefined}
                onChange={(event) => setState({ ...state, count: event.target.value })}
              />
              {other?.error && (
                <p role="alert" id="bitwise-count-error" className="mt-1 text-sm text-destructive">
                  {other.error}
                </p>
              )}
            </div>
          )}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{operations[operation][1]}</p>
      </div>
      <Result result={result} hint={hint} />
    </div>
  );
}
