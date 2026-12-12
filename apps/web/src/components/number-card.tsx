import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getFormatRange } from "@/lib/binary-math";
import {
  bitCount,
  encodings,
  groupBits,
  scaledDecimal,
  storedDecimal,
  type OperandInput,
} from "@/lib/operations";
import type { FormatConfig, NumberValue } from "@/lib/types";

interface NumberCardProps {
  name: "A" | "B";
  input: OperandInput;
  format: FormatConfig;
  value: NumberValue | null;
  error?: string;
  onChange: (input: OperandInput) => void;
}

export function NumberCard({ name, input, format, value, error, onChange }: NumberCardProps) {
  const id = `operand-${name}`;
  const decimal = input.encoding === "decimal";
  const { min, max, scale } = getFormatRange(format);
  const rounded = value && value.rawInt / scale !== value.decimal;
  const description = decimal
    ? `De ${min} a ${scaledDecimal(max * scale, format.fractionalBits)}`
    : `${bitCount(format.totalBits)} sin espacios`;
  return (
    <div className="min-w-0">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2">
        <Label className="leading-5" htmlFor={id}>
          Operando {name}
        </Label>
        <Select
          value={input.encoding}
          onValueChange={(encoding) => {
            if (encoding !== input.encoding)
              onChange({ encoding: encoding as OperandInput["encoding"], text: "" });
          }}
        >
          <SelectTrigger
            aria-label={`Representación del operando ${name}`}
            size="sm"
            className="border-transparent bg-transparent px-2 hover:bg-muted"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" collisionPadding={12}>
            {Object.entries(encodings).map(([encoding, label]) => (
              <SelectItem key={encoding} value={encoding} className="min-h-11">
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Input
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        inputMode={decimal ? "text" : "numeric"}
        value={input.text}
        aria-invalid={!!error}
        aria-describedby={`${id}-detail`}
        onChange={(event) => onChange({ ...input, text: event.target.value })}
        className={`h-14 px-3 font-mono tracking-tight ${input.text.length > 16 ? "text-base" : "text-2xl"}`}
      />
      <div
        id={`${id}-detail`}
        className="mt-2 min-h-5 text-sm text-muted-foreground [overflow-wrap:anywhere]"
        aria-live="polite"
      >
        {error ? (
          <p className="text-destructive">{error}</p>
        ) : value ? (
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {(!decimal || rounded || input.text.length > 16) && (
              <span>
                {decimal ? "Almacenado" : "Decimal"}{" "}
                <span className="font-mono text-foreground">{storedDecimal(value)}</span>
              </span>
            )}
            {(input.encoding !== "a2" || format.totalBits > 16) && (
              <span>
                Binario A2{" "}
                <span className="font-mono text-foreground">
                  {groupBits(value.bin, format.fractionalBits)}
                </span>
              </span>
            )}
          </div>
        ) : (
          description
        )}
      </div>
    </div>
  );
}
