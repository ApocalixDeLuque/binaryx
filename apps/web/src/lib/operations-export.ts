import {
  encodings,
  resultDecimal,
  roundingModes,
  storedDecimal,
  type Calculation,
  type Workspace,
} from "./operations";

function extraRows(data: Calculation, state: Workspace): string[][] {
  const rows: string[][] = [];
  for (const [name, input, value] of [
    ["A", state.a, data.operandA],
    ["B", state.b, data.operandB],
  ] as const) {
    if (input.encoding !== "decimal")
      rows.push([`${name} (${encodings[input.encoding]})`, input.text]);
    if (String(value.decimal) !== storedDecimal(value))
      rows.push([`${name} (almacenado)`, storedDecimal(value)]);
  }
  if (data.method === "fixed") {
    rows.push(["Redondeo", roundingModes[data.roundingMode]]);
    if (data.result.saturated) rows.push(["Saturación", "Sí"]);
  }
  if (data.method === "sum" && data.result.flags.V) rows.push(["Desbordamiento con signo", "Sí"]);
  return rows;
}

export function textSummary(data: Calculation, state: Workspace) {
  const { format, operation, operandA, operandB, result } = data;
  return [
    "binaryx - Resultado",
    "====================================",
    "",
    `Formato: ${format}`,
    `Operación: ${operation}`,
    `Operando A: ${operandA.decimal} (${operandA.bin})`,
    `Operando B: ${operandB.decimal} (${operandB.bin})`,
    ...extraRows(data, state).map(([key, value]) => `${key}: ${value}`),
    `Resultado: ${resultDecimal(data)} (${result.result})`,
  ].join("\n");
}

export function binarySummary({ operandA, operandB, result }: Calculation) {
  return [`A: ${operandA.bin}`, `B: ${operandB.bin}`, `Resultado: ${result.result}`].join("\n");
}

export function csvSummary(data: Calculation, state: Workspace) {
  const { format, operation, operandA, operandB, result } = data;
  return [
    ["Campo", "Valor"],
    ["Formato", format],
    ["Operación", operation],
    ["A (decimal)", String(operandA.decimal)],
    ["A (bin)", operandA.bin],
    ["B (decimal)", String(operandB.decimal)],
    ["B (bin)", operandB.bin],
    ...extraRows(data, state),
    ["Resultado (decimal)", resultDecimal(data)],
    ["Resultado (bin)", result.result],
  ]
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

export function jsonSummary(data: Calculation, state: Workspace) {
  const { format, operation, operandA, operandB, result } = data;
  return JSON.stringify(
    {
      app: "binaryx",
      format,
      operation,
      operandA,
      operandB,
      result,
      ...(data.method === "fixed" && { roundingMode: data.roundingMode }),
      ...(state.a.encoding !== "decimal" || state.b.encoding !== "decimal"
        ? { inputs: { a: state.a, b: state.b } }
        : {}),
      exportedAt: new Date().toISOString(),
    },
    null,
    2,
  );
}
