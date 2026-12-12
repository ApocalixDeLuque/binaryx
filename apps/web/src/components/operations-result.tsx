import { ExportBar } from "@/components/export-bar";
import {
  bitCount,
  groupBits,
  hexWord,
  resultDecimal,
  scaledDecimal,
  type Calculation,
  type Workspace,
} from "@/lib/operations";

function ResultNotice({ data }: { data: Calculation }) {
  const { operandA, operandB } = data;
  const { fractionalBits, totalBits } = operandA.format;
  if (data.method === "sum" && data.result.flags.V) {
    const exact = scaledDecimal(operandA.rawInt + operandB.rawInt, fractionalBits);
    return (
      <p
        role="status"
        className="mt-4 rounded-lg bg-warning px-3 py-2 text-sm text-warning-foreground [overflow-wrap:anywhere]"
      >
        <strong className="font-medium">Desbordamiento con signo.</strong> La suma es {exact}. Al
        conservar solo {bitCount(totalBits)} se obtiene {resultDecimal(data)}.
      </p>
    );
  }
  if (data.method === "fixed" && data.result.saturated) {
    return (
      <p
        role="status"
        className="mt-4 rounded-lg bg-warning px-3 py-2 text-sm text-warning-foreground [overflow-wrap:anywhere]"
      >
        <strong className="font-medium">Saturación.</strong> El producto queda fuera del rango de Q
        {data.format} y se limita a {resultDecimal(data)}.
      </p>
    );
  }
  return null;
}

export function OperationsResult({ data, state }: { data: Calculation | null; state: Workspace }) {
  const { fractionalBits } = state.format;
  const decimal = data && resultDecimal(data);
  return (
    <section aria-label="Resultado" className="rounded-b-xl border-t bg-muted/50 p-4 sm:px-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-5">
        <div
          aria-live="polite"
          aria-atomic="true"
          className="min-w-0 flex-1 [overflow-wrap:anywhere]"
        >
          {data && decimal ? (
            <dl className="flex flex-wrap items-baseline gap-x-3 gap-y-2 sm:gap-x-6">
              <div className="min-w-0">
                <dt className="text-sm font-medium">
                  <span className="max-sm:sr-only">Resultado </span>
                  <span className="max-sm:capitalize">decimal</span>
                </dt>
                <dd
                  className={`mt-1 font-mono font-medium tracking-tight text-signal ${decimal.length > 16 ? "text-xl sm:text-2xl" : "text-3xl"}`}
                >
                  {decimal}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-sm text-muted-foreground">
                  Binario A2 ({bitCount(data.result.result.length)})
                </dt>
                <dd className="mt-1 font-mono text-base leading-9">
                  {groupBits(data.result.result, fractionalBits)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-sm text-muted-foreground">Hexadecimal</dt>
                <dd className="mt-1 font-mono text-base leading-9">
                  {hexWord(data.result.result)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Escribe un número válido en A y en B.</p>
          )}
        </div>
        <ExportBar key={data ? JSON.stringify(state) : "empty"} data={data} state={state} />
      </div>
      {data && <ResultNotice data={data} />}
    </section>
  );
}
