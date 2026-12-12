"use client";

import { useId, type ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";
import { bases } from "@/components/conversion-state";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getBaseName, getBaseNumber, type BaseType } from "@/lib/base-conversions";
import { cn } from "@/lib/utils";

interface BaseSelectionProps {
  fromBase: BaseType;
  toBase: BaseType;
  onFromBaseChange?: (base: BaseType) => void;
  onToBaseChange?: (base: BaseType) => void;
  onSwapBases?: () => void;
  inputId?: string;
  outputId?: string;
  inputContent?: ReactNode;
  outputContent?: ReactNode;
}

function BaseField({
  name,
  base,
  label,
  fieldId,
  onChange,
  children,
}: {
  name: "from" | "to";
  base: BaseType;
  label: string;
  fieldId?: string;
  onChange?: (base: BaseType) => void;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col p-4 sm:px-5 md:row-span-3 md:grid md:grid-rows-subgrid",
        name === "from" ? "pb-6 md:pr-8 md:pb-4" : "pt-6 md:pt-4 md:pl-8",
      )}
    >
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <Label htmlFor={fieldId ?? id} className="text-base">
          {label}
        </Label>
        {onChange ? (
          <Select
            name={name}
            value={base}
            onValueChange={(value) => {
              const next = bases.find((option) => option === value);
              if (next) onChange(next);
            }}
          >
            <SelectTrigger
              id={id}
              aria-label={name === "from" ? "Base de entrada" : "Base de salida"}
              className="min-w-40 shadow-none"
            >
              <SelectValue>
                {getBaseName(base)}
                <span className="font-mono text-sm text-muted-foreground">
                  {getBaseNumber(base)}
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {bases.map((option) => (
                <SelectItem key={option} value={option}>
                  {getBaseName(option)}
                  <span className="font-mono text-sm text-muted-foreground">
                    {getBaseNumber(option)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span>{getBaseName(base)}</span>
        )}
      </div>
      {children}
    </div>
  );
}

export function BaseSelection({
  fromBase,
  toBase,
  onFromBaseChange,
  onToBaseChange,
  onSwapBases,
  inputId,
  outputId,
  inputContent,
  outputContent,
}: BaseSelectionProps) {
  return (
    <div className="grid min-w-0 grid-cols-1 md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
      <BaseField
        name="from"
        base={fromBase}
        label="Entrada"
        fieldId={inputId}
        onChange={
          onFromBaseChange &&
          ((next) => (next === toBase && onSwapBases ? onSwapBases() : onFromBaseChange(next)))
        }
      >
        {inputContent}
      </BaseField>
      <div className="relative h-px bg-border md:row-span-3 md:h-auto">
        {onSwapBases && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            title="Intercambiar bases"
            aria-label="Intercambiar bases"
            className="absolute top-1/2 left-1/2 z-10 size-11 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-card shadow-none dark:bg-card"
            onClick={onSwapBases}
          >
            <ArrowLeftRight aria-hidden className="size-5 rotate-90 md:rotate-0" />
          </Button>
        )}
      </div>
      <BaseField
        name="to"
        base={toBase}
        label="Resultado"
        fieldId={outputId}
        onChange={
          onToBaseChange &&
          ((next) => (next === fromBase && onSwapBases ? onSwapBases() : onToBaseChange(next)))
        }
      >
        {outputContent}
      </BaseField>
    </div>
  );
}
