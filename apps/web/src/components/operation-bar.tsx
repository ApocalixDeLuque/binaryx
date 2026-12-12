import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExamplesList } from "@/components/examples-list";
import { FormatConfigComponent } from "@/components/format-config";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { clearOperands, roundingModes, type Workspace } from "@/lib/operations";
import type { RoundingMode } from "@/lib/types";

interface OperationBarProps {
  state: Workspace;
  onChange: (next: Workspace) => void;
}

export function OperationBar({ state, onChange }: OperationBarProps) {
  return (
    <div className="border-b px-4 py-2 sm:px-5 sm:py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Operación"
          className="flex flex-1 rounded-lg bg-muted p-1 md:flex-none"
        >
          {(["+", "×"] as const).map((operation) => (
            <Button
              type="button"
              key={operation}
              variant={state.operation === operation ? "default" : "ghost"}
              aria-pressed={state.operation === operation}
              onClick={() => onChange({ ...state, operation })}
              className="h-10 flex-1 gap-1.5 rounded-md px-2 sm:px-4"
            >
              <span aria-hidden className="text-lg">
                {operation}
              </span>
              {operation === "+" ? "Suma" : "Multiplicación"}
            </Button>
          ))}
        </div>
        <div className="order-last flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 md:ml-auto md:w-auto">
          <FormatConfigComponent
            format={state.format}
            onFormatChange={(format) => onChange(clearOperands(state, format))}
          />
          <ExamplesList onLoadExample={onChange} />
        </div>
        <Button
          variant="ghost"
          type="button"
          size="icon"
          className="md:order-last"
          title="Limpiar operandos"
          aria-label="Limpiar operandos"
          disabled={!state.a.text && !state.b.text}
          onClick={() => onChange(clearOperands(state))}
        >
          <Eraser aria-hidden />
        </Button>
      </div>
      {state.operation === "×" && state.format.fractionalBits > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Label htmlFor="product-rounding">Redondeo del producto</Label>
          <Select
            value={state.roundingMode}
            onValueChange={(value) => onChange({ ...state, roundingMode: value as RoundingMode })}
          >
            <SelectTrigger id="product-rounding" className="w-full sm:w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent collisionPadding={12}>
              {Object.entries(roundingModes).map(([mode, label]) => (
                <SelectItem className="min-h-11" key={mode} value={mode}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
