import {
  encodings,
  groupBits,
  hexWord,
  resultDecimal,
  roundingModes,
  storedDecimal,
  type Calculation,
  type Workspace,
} from "@/lib/operations";
import "./operations-print.css";

export function OperationsPrint({ data, state }: { data: Calculation; state: Workspace }) {
  const { operandA, operandB, result } = data;
  const { fractionalBits } = state.format;
  return (
    <section id="operations-print" className="mt-8 hidden [overflow-wrap:anywhere] print:block">
      <p>Binaryx</p>
      <h2 className="mt-6 text-2xl font-semibold">
        {data.method === "sum"
          ? "Suma"
          : data.method === "booth"
            ? "Multiplicación de Booth"
            : "Multiplicación en punto fijo"}
      </h2>
      <p>Formato {data.format} con signo</p>
      {data.method === "fixed" && <p>Redondeo del producto: {roundingModes[data.roundingMode]}</p>}
      <dl className="mt-6 divide-y border-y [&>div]:py-4 [&_dt]:font-medium [&_dd]:font-mono">
        {(
          [
            ["A", state.a, operandA],
            ["B", state.b, operandB],
          ] as const
        ).map(([name, input, value]) => (
          <div key={name}>
            <dt>Operando {name}</dt>
            <dd>
              {encodings[input.encoding]}: {input.text.trim()}
            </dd>
            <dd>Almacenado: {storedDecimal(value)}</dd>
            <dd>A2: {groupBits(value.bin, fractionalBits)}</dd>
          </div>
        ))}
        <div>
          <dt>Resultado decimal</dt>
          <dd className="text-2xl">{resultDecimal(data)}</dd>
          <dd>A2: {groupBits(result.result, fractionalBits)}</dd>
          <dd>Hexadecimal: {hexWord(result.result)}</dd>
        </div>
      </dl>
      {data.method === "sum" && (
        <div className="mt-4">
          <p className="font-mono">
            {(["C", "V", "Z", "N"] as const)
              .map((flag) => `${flag} = ${Number(data.result.flags[flag])}`)
              .join("   ")}
          </p>
          {data.result.flags.V && <p>La suma excede el rango con signo.</p>}
        </div>
      )}
      {data.method === "fixed" && data.result.saturated && (
        <p className="mt-4">El producto se limitó al rango del formato por saturación.</p>
      )}
    </section>
  );
}
