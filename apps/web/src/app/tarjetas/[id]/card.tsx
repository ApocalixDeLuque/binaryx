import type { Entry } from "@/lib/catalog";
import { conversionGuides } from "@/lib/conversion-guides";

const ink = "#15171b";
const cobalt = "#3045ef";

type Example = [from: string, input: string, to: string, output: string];

const examples: Record<string, Example> = {
  "/herramientas": ["Carácter", "A", "Código ASCII", "65"],
  "/conversiones": ["Decimal", "45", "Hexadecimal", "2D"],
  "/operaciones": ["Suma binaria", "101 + 11", "Resultado", "1000"],
  "/bases-2-36": ["Base 3", "102", "Decimal", "11"],
  "/texto-binario": ["Texto", "A", "Binario UTF-8", "01000001"],
  "/operaciones-bit-a-bit": ["NOT en 8 bits", "01001101", "Resultado", "10110010"],
  "/ieee-754": ["Decimal", "−13.25", "Hexadecimal en 32 bits", "C1540000"],
  "/bits-y-bytes": ["Kibibytes", "1 KiB", "Bytes", "1024 B"],
  "/aprender": ["Decimal", "13", "Binario", "1101"],
  "/aprender/bits": ["Un byte", "00101101", "Decimal", "45"],
  "/aprender/bases": ["Binario", "10", "Decimal", "2"],
  "/aprender/conversiones": ["Decimal", "22", "Binario", "10110"],
  "/aprender/octal-y-hexadecimal": ["Octal", "55.5", "Hexadecimal", "2D.A"],
  "/aprender/fracciones": ["Decimal", "0.625", "Binario", "0.101"],
  "/aprender/numeros-con-signo": ["Complemento a dos", "1011", "Decimal", "−5"],
  "/aprender/suma-y-resta": ["Resta binaria", "101 − 11", "Resultado", "10"],
  "/aprender/multiplicacion": ["Producto decimal", "3 × (−5)", "Complemento a dos", "11110001"],
  "/aprender/punto-fijo": ["Formato 4.2 en C2", "1110.11", "Decimal", "−1.25"],
  "/aprender/bytes": ["Sensor en hexadecimal", "FB FF 05", "Temperatura", "−1.25 °C"],
};

function exampleFor(href: string): Example {
  const guide = conversionGuides.find((item) => item.href === href);
  if (guide) return [guide.fromName, guide.input, guide.toName, guide.output];
  const example = examples[href];
  if (!example) throw new Error(`Falta el ejemplo para la tarjeta de ${href}`);
  return example;
}

function panel(label: string, value: string, result = false) {
  const color = result ? "white" : ink;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: 470,
        height: 236,
        borderRadius: 18,
        backgroundColor: result ? cobalt : "#eff0f2",
        color,
      }}
    >
      <div style={{ fontSize: 32, letterSpacing: "-0.03em" }}>{label}</div>
      <div
        style={{
          display: "flex",
          height: 126,
          alignItems: "center",
          fontSize: Math.min(112, 680 / value.length),
          letterSpacing: "-0.02em",
          WebkitTextStroke: `2px ${color}`,
        }}
      >
        {value}
      </div>
    </div>
  );
}

export function card({ title, href, group }: Entry) {
  const [from, input, to, output] = exampleFor(href);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        backgroundColor: "white",
        color: ink,
        padding: "68px 76px 76px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 48,
            letterSpacing: "-0.07em",
            WebkitTextStroke: `1.5px ${ink}`,
          }}
        >
          <svg width="30" height="50" viewBox="0 0 30 50" fill={ink} style={{ marginRight: 13 }}>
            <path d="M6 0h13v23h-8V8H6Z" />
            <ellipse cx="15" cy="37.5" rx="13" ry="12.5" />
            <ellipse cx="15" cy="37.5" rx="5" ry="5" fill="white" />
          </svg>
          binaryx
        </div>
        <div style={{ fontSize: 34, color: cobalt, letterSpacing: "-0.03em" }}>
          {href === "/herramientas" ? "Directorio" : group}
        </div>
      </div>
      <div
        style={{
          fontSize: Math.min(96, 2150 / title.length),
          letterSpacing: "-0.045em",
          lineHeight: 1,
          WebkitTextStroke: `2px ${ink}`,
        }}
      >
        {title}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {panel(from, input)}
        <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
          <path d="M4 30H54M33 9L54 30L33 51" stroke={ink} strokeWidth="6" />
        </svg>
        {panel(to, output, true)}
      </div>
    </div>
  );
}
