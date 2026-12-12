"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { bases, defaultConversion } from "@/components/conversion-state";
import { conversionSuffix } from "@/components/conversion-url";
import { observeOverflow } from "@/components/results/scroll-region";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getBaseName, getBaseNumber, type BaseType } from "@/lib/base-conversions";

const pageSize = 16;
const weights = [128, 64, 32, 16, 8, 4, 2, 1];
const digits = {
  decimal: { pattern: /^\d+$/, hint: "Usa solo dígitos del 0 al 9." },
  binary: { pattern: /^[01]+$/, hint: "En binario solo puedes usar 0 y 1." },
  octal: { pattern: /^[0-7]+$/, hint: "En octal solo puedes usar dígitos del 0 al 7." },
  hexadecimal: { pattern: /^[0-9a-f]+$/i, hint: "Usa dígitos del 0 al 9 y letras de la A a la F." },
} satisfies Record<BaseType, { pattern: RegExp; hint: string }>;

function format(value: number, base: BaseType) {
  const text = value.toString(getBaseNumber(base)).toUpperCase();
  return base === "binary" ? text.padStart(8, "0") : text;
}

function lookup(input: string, base: BaseType) {
  const text = input.trim();
  if (!text) return { value: null, error: "" };
  const { pattern, hint } = digits[base];
  if (!pattern.test(text)) return { value: null, error: hint };
  const value = Number.parseInt(text, getBaseNumber(base));
  if (value > 255) {
    return {
      value: null,
      error: `Escribe un número entre 0 y ${format(255, base)} en ${getBaseName(base).toLowerCase()}.`,
    };
  }
  return { value, error: "" };
}

function ByteExplanation({ value, base }: { value: number; base: BaseType }) {
  const binary = format(value, "binary");
  const terms = weights.filter((weight) => value & weight);
  const target = base === "decimal" ? "binary" : "decimal";
  const suffix = conversionSuffix(defaultConversion(base, target, format(value, base)));

  return (
    <div className="mt-4">
      <dl className="mb-4 flex flex-wrap justify-between gap-x-3 gap-y-2 border-y py-3">
        {bases.map((item) => (
          <div key={item}>
            <dt className="text-muted-foreground">{getBaseName(item)}</dt>
            <dd className="font-mono font-medium">{format(value, item)}</dd>
          </div>
        ))}
      </dl>
      <p>
        En binario, cada posición vale el doble que la de su derecha. Suma los valores que tienen un
        1 encima.
      </p>
      <div
        aria-hidden="true"
        className="mt-3 grid grid-cols-4 gap-1 text-center font-mono @[15rem]:grid-cols-8"
      >
        {weights.map((weight, index) => (
          <div
            key={weight}
            className={binary[index] === "1" ? "font-medium text-signal" : "text-muted-foreground"}
          >
            <span
              className={`mb-1 block rounded-sm py-1 text-base ${binary[index] === "1" ? "bg-positive" : "bg-muted"}`}
            >
              {binary[index]}
            </span>
            {weight}
          </div>
        ))}
      </div>
      <p className="mt-3" role="status">
        <span className="sr-only">
          {binary} en binario equivale a {value} en decimal, {format(value, "octal")} en octal y{" "}
          {format(value, "hexadecimal")} en hexadecimal.{" "}
        </span>
        {value === 0 ? (
          "Todos los bits son 0. El resultado es 0."
        ) : terms.length === 1 ? (
          <>
            El único 1 está en la posición que vale{" "}
            <strong className="font-mono font-medium">{value}</strong>.
          </>
        ) : (
          <span className="font-mono text-base">
            {terms.join(" + ")} = <strong className="font-medium text-signal">{value}</strong>
          </span>
        )}
      </p>
      <Link
        href={`/conversiones?${suffix.slice(1)}`}
        prefetch={false}
        className="bx-study-link inline-flex min-h-11 items-center [@media(scripting:none)]:hidden"
      >
        Ver el cálculo paso a paso
      </Link>
    </div>
  );
}

export function ByteReference() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [base, setBase] = useState<BaseType>("decimal");
  const [input, setInput] = useState("13");
  const { value, error } = lookup(input, base);
  const start = Math.floor((value ?? 0) / pageSize) * pageSize;
  const end = start + pageSize - 1;

  function changeBase(next: string) {
    const option = bases.find((item) => item === next);
    if (!option) return;
    if (value !== null) setInput(format(value, option));
    setBase(option);
  }

  return (
    <section
      id="tabla"
      aria-labelledby="tabla-titulo"
      className="flex min-w-0 flex-wrap gap-x-8 gap-y-4 text-sm leading-relaxed"
    >
      <div className="@container min-w-0 flex-[2_1_17rem]">
        <h2 id="tabla-titulo" className="bx-section-title">
          Tabla de conversiones
        </h2>
        <p className="mt-2 text-muted-foreground">
          Cada fila muestra el mismo número en cuatro bases. Con 8 bits sin signo puedes contar de 0
          a 255.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 [@media(scripting:none)]:hidden">
          <div className="min-w-0 flex-[1_1_8.5rem]">
            <Label className="mb-2" htmlFor="tabla-base">
              Base
            </Label>
            <Select value={base} onValueChange={changeBase} disabled={!ready}>
              <SelectTrigger id="tabla-base" className="w-full px-2 @sm:px-3">
                <SelectValue>{getBaseName(base)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {bases.map((item) => (
                  <SelectItem key={item} value={item}>
                    {getBaseName(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 flex-[1_1_7rem]">
            <Label className="mb-2" htmlFor="tabla-numero">
              Buscar número
            </Label>
            <Input
              id="tabla-numero"
              className="font-mono"
              value={input}
              readOnly={!ready}
              inputMode={base === "hexadecimal" ? "text" : "numeric"}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "tabla-error" : undefined}
              onFocus={(event) => event.currentTarget.select()}
              onMouseDown={(event) => {
                if (event.button !== 0 || event.currentTarget === document.activeElement) return;
                event.preventDefault();
                event.currentTarget.focus();
              }}
              onChange={(event) => setInput(event.target.value)}
            />
          </div>
        </div>
        {error && (
          <p className="mt-2 text-destructive" id="tabla-error" role="alert">
            {error}
          </p>
        )}
        {value !== null && <ByteExplanation value={value} base={base} />}
      </div>
      <div className="@container min-w-0 flex-[3_1_25.5rem]">
        <div
          role="group"
          aria-label="Páginas de la tabla"
          className="mb-2 flex items-center justify-between gap-2 [@media(scripting:none)]:hidden"
        >
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="w-[44px] px-0"
            aria-label="Página anterior"
            disabled={!ready || start === 0}
            onClick={() => setInput(format(start - pageSize, base))}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span role="status" className="text-center">
            <span className="font-mono">
              {start}–{end}
            </span>{" "}
            en decimal
          </span>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="w-[44px] px-0"
            aria-label="Página siguiente"
            disabled={!ready || end === 255}
            onClick={() => setInput(format(start + pageSize, base))}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <Table
          aria-label="Equivalencias de un byte sin signo"
          className="[&_:is(th,td)]:px-1 [&_:is(th,td)]:py-1.5 @[23rem]:[&_:is(th,td)]:px-3"
          containerProps={{
            ref: observeOverflow,
            tabIndex: 0,
            role: "region",
            "aria-label": "Valores en cuatro bases",
          }}
        >
          <TableHeader className="bg-muted">
            <TableRow>
              {bases.map((item) => (
                <TableHead key={item} scope="col" className="text-right">
                  {getBaseName(item)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="text-right font-mono">
            {Array.from({ length: pageSize }, (_, index) => {
              const number = start + index;
              return (
                <TableRow
                  key={number}
                  aria-current={number === value ? "true" : undefined}
                  className="aria-current:bg-positive aria-current:font-medium aria-current:text-signal"
                >
                  <th scope="row" className="font-medium">
                    {number}
                  </th>
                  <TableCell>{format(number, "binary")}</TableCell>
                  <TableCell>{format(number, "octal")}</TableCell>
                  <TableCell>{format(number, "hexadecimal")}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
