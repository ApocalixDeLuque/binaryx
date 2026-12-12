import { observeOverflow } from "@/components/results/scroll-region";
import { CopyResult } from "@/components/conversion-copy";
import type { BitwiseResult } from "@/lib/bitwise";
import { groupBits } from "@/lib/operations";

function BitColumns({ result }: { result: BitwiseResult }) {
  const rows = [
    { label: "A", bits: result.a },
    ...(result.b ? [{ label: "B", bits: result.b }] : []),
    { label: "R", bits: result.binary },
  ];
  const width = result.binary.length;
  const columns = Math.min(width, 8);
  const layout =
    width <= 8
      ? ""
      : width === 16
        ? "@min-[34rem]:grid-cols-2"
        : "@min-[34rem]:grid-cols-2 @min-[62rem]:grid-cols-4";
  return (
    <div className={`grid min-w-0 gap-x-5 gap-y-3 ${layout}`}>
      {Array.from({ length: width / columns }, (_, block) => {
        const offset = block * columns;
        const highest = width - offset - 1;
        return (
          <div
            role="region"
            aria-label={`Columnas del bit ${highest} al ${highest - columns + 1}`}
            ref={observeOverflow}
            key={offset}
            className="min-w-0 overflow-x-auto"
          >
            <table
              aria-label={`Bits del ${highest} al ${highest - columns + 1}`}
              className="w-full min-w-[14.5rem] table-fixed border-separate border-spacing-0.5 text-center font-mono"
            >
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th scope="col" className="font-sans font-medium">
                    Bit
                  </th>
                  {Array.from({ length: columns }, (_, index) => (
                    <th key={index} scope="col" className="font-normal">
                      {highest - index}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ label, bits }) => (
                  <tr key={label}>
                    <th scope="row" className="py-1 font-medium">
                      {label === "R" ? (
                        <>
                          <span aria-hidden>R</span>
                          <span className="sr-only">Resultado</span>
                        </>
                      ) : (
                        label
                      )}
                    </th>
                    {Array.from(bits.slice(offset, offset + columns), (bit, index) => (
                      <td
                        key={index}
                        className={`rounded-sm py-1 text-lg font-medium ${
                          label === "R"
                            ? bit === "1"
                              ? "bg-[var(--bit-on)] text-[var(--bit-foreground)]"
                              : "bg-positive text-signal"
                            : "bg-muted"
                        }`}
                      >
                        {bit}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

export function Result({ result, hint }: { result: BitwiseResult | null; hint: string }) {
  const binary = result?.binary ?? "";
  const grouped = groupBits(binary);
  return (
    <section aria-label="Resultado" className="border-t p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="bx-section-title">Resultado</h2>
        <CopyResult
          key={binary}
          value={binary}
          grouped={grouped}
          onCopy={() => navigator.clipboard.writeText(binary)}
        />
      </div>
      {result ? (
        <div
          className={`grid items-center gap-4 ${binary.length <= 8 ? "@min-[36rem]:grid-cols-2 @min-[36rem]:gap-8" : ""}`}
        >
          <BitColumns result={result} />
          <dl
            aria-live="polite"
            aria-atomic="true"
            className="flex min-w-0 flex-wrap gap-x-6 gap-y-2 text-sm [overflow-wrap:anywhere]"
          >
            <div className="w-full">
              <dt className="text-muted-foreground">R en binario</dt>
              <dd className="font-mono text-xl font-medium text-signal">{grouped}</dd>
            </div>
            {[
              ["Decimal sin signo", result.unsigned],
              ["Decimal con signo", result.signed],
              ["Hexadecimal", "0x" + result.hex],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-mono text-lg font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {result && (
        <p className="mt-3 text-sm text-muted-foreground">
          Con signo, el primer bit de la izquierda indica si el número es negativo. Aquí es{" "}
          <span className="font-mono">{binary[0]}</span>, así que{" "}
          {binary[0] === "1"
            ? `en complemento a dos restamos ${(BigInt(1) << BigInt(binary.length)).toString()} al valor sin signo.`
            : "ambas lecturas coinciden."}
        </p>
      )}
    </section>
  );
}
