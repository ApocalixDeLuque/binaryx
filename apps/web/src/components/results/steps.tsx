import { StepTable } from "@/components/results/step-table";
import { cleanFormattedValue, getBaseNumber, type ConversionResult } from "@/lib/base-conversions";

function DecimalSteps({ result }: { result: ConversionResult }) {
  const base = getBaseNumber(result.outputBase);
  const count = result.integerSteps?.length ?? 0;
  const divisions = result.steps.slice(0, count);
  const products = result.steps.slice(count, result.rounding ? -1 : undefined);
  const whole = divisions
    .map((step) => step.remainder)
    .reverse()
    .join("");
  const digits = products
    .slice(0, result.rounding?.precision)
    .map((step) => step.remainder)
    .join("");
  const zeros =
    result.outputBase === "binary" && !result.hasFractionalPart && !result.isNegative
      ? cleanFormattedValue(result.output).length - whole.length
      : 0;

  return (
    <>
      <div>
        <p>
          Divide entre {base}. El cociente es la parte entera del resultado y el residuo es lo que
          sobra. Divide cada cociente hasta obtener cero.
        </p>
        {base === 16 && <p>Los residuos del 10 al 15 se escriben con las letras A a F.</p>}
        <StepTable
          title="Divisiones sucesivas"
          steps={divisions}
          columns={["División", "Cociente", "Residuo"]}
        />
        <p className="mt-3 text-sm">
          Lee los residuos de abajo hacia arriba para obtener <code>{whole}</code>.
          {zeros > 0 &&
            ` Añade ${zeros === 1 ? "un cero" : zeros + " ceros"} a la izquierda para completar ${whole.length + zeros} bits.`}
        </p>
      </div>
      {products.length > 0 && (
        <div>
          <p>
            Multiplica la fracción por {base}. Anota la parte entera y repite con la fracción que
            queda.
          </p>
          <StepTable
            title="Multiplicaciones sucesivas"
            steps={products}
            columns={["Multiplicación", "Producto", "Cifra"]}
          />
          <p className="mt-3 text-sm">
            Escribe <code>{digits}</code> después del punto
            {result.rounding ? " antes de redondear" : ""}.
          </p>
        </div>
      )}
    </>
  );
}

function PositionalSteps({ result }: { result: ConversionResult }) {
  const base = getBaseNumber(result.inputBase);
  const terms = result.rounding ? result.steps.slice(0, -1) : result.steps;
  const wholeLength = cleanFormattedValue(result.input).replace(/^-/, "").split(".")[0].length;
  return (
    <div>
      <p>
        Las unidades valen {base}
        <sup>0</sup> = 1. Cada posición a la izquierda vale {base} veces la anterior. Multiplica
        cada cifra por el valor de su posición y suma los resultados.
        {result.hasFractionalPart &&
          ` A la derecha del punto, cada posición vale 1/${base} de la anterior.`}
      </p>
      <StepTable
        title="Valor de cada posición"
        columns={["Operación", "Aporte decimal"]}
        fractionStart={wholeLength}
        steps={terms}
      />
      {terms.length <= 12 && !result.rounding && (
        <p className="mt-3 font-mono text-sm">
          {terms.map((step) => step.output).join(" + ")} ={" "}
          {cleanFormattedValue(result.unsignedResult ?? result.output).replace(/^-/, "")}
        </p>
      )}
    </div>
  );
}

function RegroupSteps({ result }: { result: ConversionResult }) {
  const { inputBase, outputBase, steps } = result;
  const [whole, fraction = ""] = cleanFormattedValue(result.input).replace(/^-/, "").split(".");
  const from = inputBase === "octal" ? 3 : inputBase === "hexadecimal" ? 4 : 1;
  const to = outputBase === "octal" ? 3 : 4;
  const expansionCount = inputBase === "binary" ? 0 : whole.length + fraction.length;
  const expansion = steps.slice(0, expansionCount);
  const groups = steps.slice(expansionCount);
  return (
    <>
      {expansion.length > 0 && (
        <div>
          <p>
            Sustituye cada cifra {inputBase === "octal" ? "octal" : "hexadecimal"} por {from} bits.{" "}
            Une los grupos en el mismo orden{fraction && " a cada lado del punto"}.
          </p>
          <StepTable
            title="Expansión a binario"
            steps={expansion}
            columns={[inputBase === "octal" ? "Cifra octal" : "Cifra hexadecimal", "Bits"]}
            separateOperation
            fractionStart={whole.length}
          />
        </div>
      )}
      {groups.length > 0 && (
        <div>
          <p>
            Forma grupos de {to} bits de derecha a izquierda en el entero.
            {fraction && " Después del punto, agrupa hacia la derecha."} Completa los extremos con
            ceros si hace falta.
          </p>
          <StepTable
            title="Agrupación de bits"
            steps={groups}
            columns={["Bits", outputBase === "octal" ? "Cifra octal" : "Cifra hexadecimal"]}
            separateOperation
            fractionStart={Math.ceil((whole.length * from) / to)}
          />
        </div>
      )}
    </>
  );
}

function SignedSteps({ result }: { result: ConversionResult }) {
  const encoding = result.inputBase === "decimal";
  const hex = result.inputBase === "hexadecimal" || result.outputBase === "hexadecimal";
  if (!result.signedSteps?.length) return null;
  const width = result.signedSteps[0].input.length * (hex ? 4 : 1);
  return (
    <div>
      <h3 className="mb-2 font-semibold">Complemento a dos</h3>
      <p>
        {encoding
          ? `Escribe el valor sin el signo menos en ${width} bits, invierte ${hex ? "las cifras" : "los bits"} y suma 1.`
          : `El primer bit es 1, así que el número es negativo. Para saber cuánto vale sin el signo, resta 1 e invierte ${hex ? "las cifras" : "los bits"} en los ${width} bits.`}
        {hex && " Para invertir una cifra hexadecimal, réstala de F."}
      </p>
      <StepTable
        title="Cálculo del complemento a dos"
        columns={["Valor", "Operación", "Resultado"]}
        steps={result.signedSteps}
        separateOperation
      />
    </div>
  );
}

export function ConversionSteps({
  result,
  signed,
  negative,
}: {
  result: ConversionResult;
  signed: boolean;
  negative: boolean;
}) {
  const rounding = result.rounding;
  const radix = getBaseNumber(result.outputBase);
  return (
    <div className="min-w-0 space-y-4 text-sm leading-5 wrap-anywhere sm:text-base">
      {result.stepsTruncated ? (
        <p>
          El número es muy largo. Se omiten los pasos intermedios y se conserva el resultado
          completo.
        </p>
      ) : result.inputBase === "decimal" ? (
        <DecimalSteps result={result} />
      ) : result.outputBase === "decimal" ? (
        <>
          {signed && (
            <p>
              Primero calcula el valor sin signo. Después aplica el complemento a dos para recuperar
              el número negativo.
            </p>
          )}
          <PositionalSteps result={result} />
        </>
      ) : (
        <RegroupSteps result={result} />
      )}
      {rounding && (
        <div>
          <h3 className="mb-2 font-semibold">Redondeo</h3>
          <p>
            Conserva {rounding.precision} cifras después del punto. La siguiente cifra es{" "}
            <code>{rounding.nextDigit.toString(radix).toUpperCase()}</code>.
            {rounding.roundedUp
              ? ` Como es al menos ${radix / 2}, suma una unidad en la última posición.`
              : ` Como es menor que ${radix / 2}, conserva la última cifra.`}
          </p>
        </div>
      )}
      {signed ? (
        <SignedSteps result={result} />
      ) : (
        negative && <p>Vuelve a colocar el signo menos delante de la magnitud.</p>
      )}
    </div>
  );
}
