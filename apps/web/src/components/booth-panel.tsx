import { OperationsTable } from "@/components/operations-table";
import { groupBits, type Calculation } from "@/lib/operations";
import type { BoothStep } from "@/lib/types";

const actions = {
  "A=A+M": "A + M",
  "A=A-M": "A − M",
  none: "Sin cambio",
} satisfies Record<BoothStep["operation"], string>;

export function BoothPanel({ data }: { data: Extract<Calculation, { method: "booth" }> }) {
  const {
    operandA,
    operandB,
    result: { steps },
  } = data;
  return (
    <div className="space-y-3">
      <p>
        Booth multiplica enteros con signo. Q empieza con el primer número ({operandA.decimal}) y M
        con el segundo ({operandB.decimal}). En la tabla, A guarda la suma parcial y empieza en
        cero.
      </p>
      <p>
        Compara el último bit de Q (Q₀) con el del paso anterior (Q₋₁, al inicio 0). Con 01 suma M a
        A, con 10 resta M y con 00 u 11 deja A igual. Después desplaza A, Q y Q₋₁ juntos un bit a la
        derecha y conserva el signo de A.
      </p>
      <OperationsTable label="Algoritmo de Booth por iteración">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 bg-muted">
              Paso
            </th>
            <th scope="col">Q₀Q₋₁ inicial</th>
            <th scope="col">Operación</th>
            <th scope="col">A final</th>
            <th scope="col">Q final</th>
            <th scope="col">Q₋₁ final</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step) => (
            <tr key={step.i}>
              <th scope="row" className="sticky left-0 bg-card font-mono">
                {step.i}
              </th>
              <td>
                {step.Q0}
                {step.Qm1}
              </td>
              <td>{actions[step.operation]}</td>
              <td>{groupBits(step.A)}</td>
              <td>{groupBits(step.Q)}</td>
              <td>{step.Qm1_new}</td>
            </tr>
          ))}
        </tbody>
      </OperationsTable>
      <p className="text-muted-foreground">
        Al final, los bits de A seguidos de los de Q forman el producto de {steps.length * 2} bits.
      </p>
    </div>
  );
}
