"use client";

import Link from "next/link";
import { useState } from "react";
import { ArithmeticPanel } from "@/components/arithmetic-panel";
import { BoothPanel } from "@/components/booth-panel";
import { CalculatorHelp, CalculatorIntro, LessonLink } from "@/components/calculator-help";
import { CalculatorWithQuery } from "@/components/calculator-with-query";
import { ConversionPanelV2 } from "@/components/conversion-panel-v2";
import { FixedPointPanel } from "@/components/fixed-point-panel";
import { NumberCard } from "@/components/number-card";
import { OperationBar } from "@/components/operation-bar";
import { OperationsPrint } from "@/components/operations-print";
import { OperationsResult } from "@/components/operations-result";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { VerificationPanel } from "@/components/verification-panel";
import {
  bitCount,
  clearOperands,
  evaluateWorkspace,
  initialWorkspace,
  readOperationLink,
  type Workspace,
} from "@/lib/operations";

const methods = {
  sum: "Suma con acarreos",
  booth: "Algoritmo de Booth",
  fixed: "Multiplicación en punto fijo",
};

function startingHint(state: Workspace) {
  if (state.a.encoding !== "decimal" || state.b.encoding !== "decimal") {
    return `En cada entrada binaria, escribe ${bitCount(state.format.totalBits)} sin espacios ni punto.`;
  }
  if (state === initialWorkspace) {
    return `Para restar ${state.b.text} a ${state.a.text}, escribe -${state.b.text} en B.`;
  }
  if (state.operation === "+") return "Para restar, escribe un número negativo en B.";
  return state.format.fractionalBits
    ? "Prueba otro redondeo para comparar el producto en punto fijo."
    : "Cambia el signo de un número y compara los productos.";
}

function OperationIntro({ state }: { state: Workspace }) {
  return (
    <CalculatorIntro hint={startingHint(state)}>
      <CalculatorHelp title="¿Qué significa A2?">
        <p>
          <strong>A2 y C2</strong> son dos nombres del complemento a dos. Aquí las operaciones usan
          A2 aunque escribas los números de otra forma.
        </p>
        <p>
          En el formato 8.0, el 5 se escribe 00000101. Para representar −5 tienes tres opciones.
        </p>
        <ul className="list-disc space-y-2 pl-4">
          <li>
            <strong>Complemento a uno (A1).</strong> Invierte cada bit para obtener 11111010.
          </li>
          <li>
            <strong>A2.</strong> Suma 1 al valor en A1 para obtener 11111011.
          </li>
          <li>
            <strong>Signo y magnitud.</strong> Cambia el primer bit a 1 para obtener 10000101.
          </li>
        </ul>
        <LessonLink href="/aprender/numeros-con-signo">
          Cómo representar números negativos
        </LessonLink>
      </CalculatorHelp>
    </CalculatorIntro>
  );
}

function Calculator({ initial }: { initial: Workspace | null }) {
  const [state, setState] = useState<Workspace | null>(initial);
  const current = state ?? clearOperands(initialWorkspace);
  const { a, b, calculation } = evaluateWorkspace(current);
  return (
    <>
      <OperationIntro state={current} />
      <div className="rounded-xl border bg-card print:hidden">
        <OperationBar state={current} onChange={setState} />
        {!state && (
          <p role="alert" className="px-4 pt-3 text-sm text-destructive sm:px-5">
            El enlace contiene una configuración inválida. Elige un formato o carga un ejemplo.
          </p>
        )}
        <div className="grid min-w-0 gap-3 p-4 pt-2 sm:grid-cols-2 sm:gap-5 sm:px-5 sm:pt-3">
          <NumberCard
            name="A"
            input={current.a}
            format={current.format}
            {...a}
            onChange={(input) => setState({ ...current, a: input })}
          />
          <NumberCard
            name="B"
            input={current.b}
            format={current.format}
            {...b}
            onChange={(input) => setState({ ...current, b: input })}
          />
        </div>
        <OperationsResult data={calculation} state={current} />
      </div>

      {calculation && <OperationsPrint data={calculation} state={current} />}

      {(a.value || b.value) && (
        <section aria-labelledby="operations-steps" className="mt-6 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="operations-steps" className="bx-section-title">
              Paso a paso
            </h2>
            {calculation?.method === "sum" && (
              <LessonLink href="/aprender/suma-y-resta">Suma y resta en binario</LessonLink>
            )}
            {calculation?.method === "booth" && (
              <LessonLink href="/aprender/multiplicacion">Multiplicación con signo</LessonLink>
            )}
            {calculation?.method === "fixed" && (
              <LessonLink href="/aprender/punto-fijo">Cómo funciona el punto fijo</LessonLink>
            )}
          </div>
          <Accordion
            type="multiple"
            defaultValue={["method"]}
            className="mt-2 border-y inert:**:animate-none!"
          >
            {calculation && (
              <>
                <AccordionItem value="method">
                  <AccordionTrigger className="py-3 text-base">
                    {methods[calculation.method]}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4">
                    {calculation.method === "sum" && <ArithmeticPanel data={calculation} />}
                    {calculation.method === "booth" && <BoothPanel data={calculation} />}
                    {calculation.method === "fixed" && <FixedPointPanel data={calculation} />}
                  </AccordionContent>
                </AccordionItem>
                <VerificationPanel data={calculation} />
              </>
            )}
            {a.value && <ConversionPanelV2 name="A" numberValue={a.value} />}
            {b.value && <ConversionPanelV2 name="B" numberValue={b.value} />}
          </Accordion>
        </section>
      )}
    </>
  );
}

export default function OperacionesPage() {
  return (
    <main id="main" className="bx-page" tabIndex={-1}>
      <h1 className="bx-title">Operaciones binarias</h1>
      <noscript>Activa JavaScript para usar la calculadora.</noscript>
      <CalculatorWithQuery>
        {(params) => <Calculator key={params.toString()} initial={readOperationLink(params)} />}
      </CalculatorWithQuery>
      <nav aria-label="Otros cálculos" className="mt-4 flex flex-wrap gap-x-6 text-sm print:hidden">
        <Link
          className="inline-flex min-h-11 items-center text-signal underline underline-offset-4"
          href="/operaciones-bit-a-bit"
        >
          AND, OR, XOR y desplazamientos
        </Link>
        <Link
          className="inline-flex min-h-11 items-center text-signal underline underline-offset-4"
          href="/ieee-754"
        >
          Punto flotante IEEE 754
        </Link>
      </nav>
    </main>
  );
}
