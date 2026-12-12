import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { LessonLink } from "@/components/calculator-help";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getFormatRange, MAX_ARITHMETIC_BITS } from "@/lib/binary-math";
import { bitCount, parseFormat, scaledDecimal } from "@/lib/operations";
import type { FormatConfig } from "@/lib/types";

const presets = ["8.0", "8.8", "16.0", "16.8", "16.16", "24.8"];

interface FormatConfigProps {
  format: FormatConfig;
  onFormatChange: (format: FormatConfig) => void;
}

function FormatPicker({ format, onFormatChange }: FormatConfigProps) {
  const [integer, setInteger] = useState(String(format.integerBits));
  const [fraction, setFraction] = useState(String(format.fractionalBits));
  const custom = parseFormat(`${integer}.${fraction}`);
  const range = custom && getFormatRange(custom);
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (custom) onFormatChange(custom);
      }}
    >
      <fieldset>
        <legend className="mb-2 font-medium">Formato con signo</legend>
        <p className="mb-3 text-sm text-muted-foreground">
          En 8.0 hay 8 bits para enteros, incluido el signo, y 0 para fracciones. En 8.8 hay otros 8
          bits para la parte fraccionaria.
        </p>
        <p className="mb-3 text-sm font-medium">Cambiar el formato borra ambos operandos.</p>
        <div className="grid grid-cols-3 gap-2">
          {presets.map((name) => (
            <Button
              key={name}
              type="button"
              className="px-2 font-mono"
              aria-pressed={format.name === name}
              variant={format.name === name ? "default" : "outline"}
              onClick={() => {
                const preset = parseFormat(name);
                if (preset) onFormatChange(preset);
              }}
            >
              {name}
            </Button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3 border-t pt-3">
        <Label className="leading-5" htmlFor="int-bits">
          Bits enteros
        </Label>
        <Label className="leading-5" htmlFor="frac-bits">
          Bits fraccionales
        </Label>
        <Input
          id="int-bits"
          inputMode="numeric"
          className="font-mono"
          value={integer}
          onChange={(e) => setInteger(e.target.value)}
          aria-invalid={!custom}
          aria-describedby="format-range"
        />
        <Input
          id="frac-bits"
          inputMode="numeric"
          className="font-mono"
          value={fraction}
          onChange={(e) => setFraction(e.target.value)}
          aria-invalid={!custom}
          aria-describedby="format-range"
        />
      </div>
      <p
        id="format-range"
        role="status"
        className="text-sm text-muted-foreground [overflow-wrap:anywhere]"
      >
        {custom && range ? (
          <>
            {bitCount(custom.totalBits)} en total, de {range.min} a{" "}
            {scaledDecimal(range.max * range.scale, custom.fractionalBits)}.
          </>
        ) : (
          <span className="text-destructive">
            Usa al menos 1 bit entero y 0 o más fraccionales. El máximo es de {MAX_ARITHMETIC_BITS}{" "}
            bits en total.
          </span>
        )}
      </p>
      <Button type="submit" disabled={!custom} className="w-full">
        Aplicar formato
      </Button>
      <LessonLink href="/aprender/punto-fijo">Cómo elegir los bits de fracción</LessonLink>
    </form>
  );
}

export function FormatConfigComponent({ format, onFormatChange }: FormatConfigProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="has-[>svg]:px-2 sm:has-[>svg]:px-3">
          Formato <span className="font-mono">{format.name}</span>
          <ChevronDown aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Formato con signo"
        collisionPadding={12}
        className="max-h-[var(--radix-popover-content-available-height)] w-88 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl shadow-sm"
      >
        <FormatPicker
          key={format.name}
          format={format}
          onFormatChange={(next) => {
            if (format.name !== next.name) onFormatChange(next);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
