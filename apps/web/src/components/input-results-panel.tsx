"use client";

import { useId, useRef } from "react";
import { X } from "lucide-react";
import { CopyResult } from "@/components/conversion-copy";
import { answer, examples } from "@/components/conversion-state";
import { displayNumber } from "@/components/formatted-number";
import { observeOverflow } from "@/components/results/scroll-region";
import { BaseSelection } from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type BaseType, type ConversionResult } from "@/lib/base-conversions";
import { cn } from "@/lib/utils";

interface InputResultsPanelProps {
  input: string;
  onInputChange: (value: string) => void;
  fromBase: BaseType;
  toBase: BaseType;
  result: ConversionResult | null;
  error: string;
  manualNegativeWarning: string;
  onConvert: () => void;
  onCopyResult: () => void | Promise<void>;
  onClearAll: () => void;
  onExample?: (value: string) => void;
  onFromBaseChange?: (base: BaseType) => void;
  onToBaseChange?: (base: BaseType) => void;
  onSwapBases?: () => void;
  grouped?: boolean;
  signed?: boolean;
}

function lengthLabel(value: string, base: BaseType) {
  const size = value.replace(/[-.]/g, "").length;
  if (base === "binary") return size === 1 ? "1 bit" : size + " bits";
  return size === 1 ? "1 dígito" : size + " dígitos";
}

const numberField =
  "my-3 min-h-14 w-full self-stretch rounded-lg border px-3 py-2 font-mono font-medium tracking-tight";

export function InputResultsPanel({
  input,
  onInputChange,
  fromBase,
  toBase,
  result,
  error,
  manualNegativeWarning,
  onConvert,
  onCopyResult,
  onClearAll,
  onExample,
  onFromBaseChange,
  onToBaseChange,
  onSwapBases,
  grouped = true,
  signed = false,
}: InputResultsPanelProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const outputId = useId();
  const messageId = useId();
  const value = result ? answer(result, signed) : "";
  const formatted = displayNumber(value, toBase);
  const choices = examples[fromBase];

  return (
    <BaseSelection
      fromBase={fromBase}
      toBase={toBase}
      onFromBaseChange={onFromBaseChange}
      onToBaseChange={onToBaseChange}
      onSwapBases={onSwapBases}
      inputId={inputId}
      outputId={outputId}
      inputContent={
        <>
          <Textarea
            ref={field}
            id={inputId}
            name="input"
            value={input}
            rows={1}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby={error || manualNegativeWarning ? messageId : undefined}
            onChange={(event) => onInputChange(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                onConvert();
              }
            }}
            placeholder={`Ej. ${choices[0]}`}
            className={cn(
              numberField,
              "max-h-60 resize-none bg-background text-2xl leading-9 break-all shadow-none placeholder:text-base focus:border-ring focus:ring-2 focus:ring-ring/25",
            )}
          />
          <div>
            {(error || manualNegativeWarning) && (
              <p
                id={messageId}
                role={error ? "alert" : "note"}
                className={cn("mb-3 text-sm", error ? "text-destructive" : "text-muted-foreground")}
              >
                {error || manualNegativeWarning}
              </p>
            )}
            <div className="@container mt-auto flex flex-wrap items-center justify-between gap-2">
              {onExample && (
                <div className="flex flex-wrap items-center gap-1 text-sm">
                  <span className="sr-only text-muted-foreground @xs:not-sr-only @xs:mr-1">
                    Ejemplos
                  </span>
                  {choices.map((example) => (
                    <Button
                      key={example}
                      type="button"
                      variant="ghost"
                      aria-label={`Usar ejemplo ${example}`}
                      className="h-11 min-w-10 rounded-lg px-2 font-mono underline decoration-border underline-offset-4 hover:decoration-current"
                      onClick={() => {
                        onExample(example);
                        field.current?.focus();
                        requestAnimationFrame(() => field.current?.select());
                      }}
                    >
                      {example}
                    </Button>
                  ))}
                </div>
              )}
              <Button
                type="button"
                variant="ghost"
                disabled={!input}
                aria-label="Limpiar entrada"
                title="Limpiar entrada"
                className="ml-auto size-11 rounded-lg text-muted-foreground lg:w-auto"
                onClick={() => {
                  onClearAll();
                  field.current?.focus();
                }}
              >
                <X aria-hidden />
                <span className="hidden lg:inline">Limpiar</span>
              </Button>
            </div>
          </div>
        </>
      }
      outputContent={
        <>
          <output
            id={outputId}
            ref={observeOverflow}
            htmlFor={inputId}
            aria-live="polite"
            aria-atomic="true"
            className={cn(
              numberField,
              "block max-h-60 overflow-y-auto border-transparent bg-muted text-3xl wrap-anywhere select-all",
              value ? "text-signal" : "text-muted-foreground",
            )}
          >
            <span className="block">{value ? (grouped ? formatted : value) : "—"}</span>
          </output>
          <div className="mt-auto flex min-h-11 flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              {value && lengthLabel(value, toBase)}
              {result?.rounding && " (redondeado)"}
            </span>
            <CopyResult
              key={toBase + value}
              value={value}
              grouped={formatted}
              onCopy={onCopyResult}
            />
          </div>
        </>
      }
    />
  );
}
