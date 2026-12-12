"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function useCopy() {
  const [feedback, setFeedback] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  const request = useRef(0);

  useEffect(
    () => () => {
      request.current++;
      window.clearTimeout(timer.current);
    },
    [],
  );

  async function copy(write: () => void | Promise<void>) {
    const id = ++request.current;
    window.clearTimeout(timer.current);
    try {
      await write();
      if (id !== request.current) return;
      setFeedback("copied");
      timer.current = window.setTimeout(() => setFeedback("idle"), 2200);
    } catch {
      if (id === request.current) setFeedback("failed");
    }
  }
  return { copy, feedback };
}

export function CopyResult({
  value,
  grouped,
  onCopy,
}: {
  value: string;
  grouped: string;
  onCopy: () => void | Promise<void>;
}) {
  const { copy, feedback } = useCopy();
  const hasOptions = value !== grouped;
  return (
    <div className="flex min-w-0 flex-col items-end gap-2">
      <div className="flex">
        <Button
          type="button"
          disabled={!value}
          className={hasOptions ? "h-11 rounded-l-lg rounded-r-none" : "h-11 rounded-lg"}
          onClick={() => copy(onCopy)}
          aria-label="Copiar resultado"
          title="Copiar sin agrupación"
        >
          {feedback === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span role="status">{feedback === "copied" ? "Copiado" : "Copiar"}</span>
        </Button>
        {hasOptions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                size="icon"
                className="size-11 rounded-l-none rounded-r-lg border-l border-primary-foreground/25"
                aria-label="Formatos para copiar"
              >
                <ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="min-h-11"
                onSelect={() => copy(() => navigator.clipboard.writeText(grouped))}
              >
                Copiar con agrupación
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" onSelect={() => copy(onCopy)}>
                Copiar sin agrupación
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {feedback === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          No se pudo copiar. Selecciona el resultado y cópialo.
        </p>
      )}
    </div>
  );
}

export function CopyLink({ path, disabled }: { path: string; disabled: boolean }) {
  const { copy, feedback } = useCopy();
  const link = () => new URL(path, window.location.origin).href;
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        disabled={disabled}
        className="ml-auto h-11 rounded-lg max-sm:has-[>svg]:px-1"
        aria-label="Copiar enlace"
        onClick={() => copy(() => navigator.clipboard.writeText(link()))}
      >
        {feedback === "copied" ? <Check aria-hidden /> : <Link2 aria-hidden />}
        <span role="status">{feedback === "copied" ? "Enlace copiado" : "Copiar enlace"}</span>
      </Button>
      {feedback === "failed" && (
        <p role="alert" className="w-full text-sm text-destructive">
          No se pudo copiar. Selecciona el enlace y cópialo.
          <span className="mt-1 block font-mono break-all text-foreground select-all">
            {link()}
          </span>
        </p>
      )}
    </>
  );
}
