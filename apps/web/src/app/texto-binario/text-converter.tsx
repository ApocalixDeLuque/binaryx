"use client";

import { Copy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { observeOverflow } from "@/components/results/scroll-region";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  convertTextBytes,
  textFormats,
  type TextEncoding,
  type TextFormat,
} from "@/lib/text-bytes";

const formats = {
  text: { label: "Texto", hint: "Los espacios y saltos de línea también cuentan." },
  binary: { label: "Binario", hint: "Usa 8 bits por byte, juntos o separados por espacios." },
  hex: {
    label: "Hexadecimal",
    hint: "Escribe dos cifras por byte, juntas o separadas por espacios.",
  },
  decimal: { label: "Decimal", hint: "Separa los bytes de 0 a 255 con espacios o comas." },
} satisfies Record<TextFormat, { label: string; hint: string }>;

const examples = [
  { text: "Hola", encoding: "ASCII" },
  { text: "Año", encoding: "UTF-8" },
  { text: "🙂", encoding: "UTF-8" },
] as const;

async function copyValue(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copiado al portapapeles.`);
  } catch {
    toast.error("No se pudo copiar. Selecciona el resultado y cópialo manualmente.");
  }
}

export function TextConverter() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [input, setInput] = useState("Año");
  const [format, setFormat] = useState<TextFormat>("text");
  const [encoding, setEncoding] = useState<TextEncoding>("UTF-8");
  // A textarea exposes CRLF and CR as LF. Never overwrite decoded bytes on an unrelated edit.
  const preserveReturns = format === "text" && input.includes("\r");
  const field = useRef<HTMLTextAreaElement>(null);
  const { values, count, error } = convertTextBytes(input, format, encoding);

  function changeFormat(value: string) {
    const next = textFormats.find((item) => item === value);
    if (!next) return;
    if (values) setInput(values[next]);
    setFormat(next);
  }

  function loadExample({ text, encoding }: (typeof examples)[number]) {
    const result = convertTextBytes(text, "text", encoding);
    if (!result.values) return;
    setEncoding(encoding);
    setInput(result.values[format]);
    field.current?.focus();
  }

  return (
    <div className="mt-5 grid min-w-0 items-start gap-5 text-sm md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-8 lg:gap-12">
      <div className="min-w-0">
        <div className="flex flex-wrap gap-3">
          <div className="min-w-0 flex-[1_1_8.5rem]">
            <Label className="mb-2" htmlFor="formato">
              Formato de entrada
            </Label>
            <Select value={format} onValueChange={changeFormat} disabled={!ready}>
              <SelectTrigger id="formato" className="w-full px-2">
                <SelectValue>{formats[format].label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {textFormats.map((item) => (
                  <SelectItem key={item} value={item} className="min-h-11">
                    {formats[item].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 flex-[1_1_7rem]">
            <Label className="mb-2" htmlFor="codificacion">
              Codificación
            </Label>
            <Select
              value={encoding}
              disabled={!ready}
              onValueChange={(value) => {
                if (value === "UTF-8" || value === "ASCII") setEncoding(value);
              }}
            >
              <SelectTrigger id="codificacion" className="w-full px-2">
                <SelectValue>{encoding}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="UTF-8" className="min-h-11">
                  UTF-8
                </SelectItem>
                <SelectItem value="ASCII" className="min-h-11">
                  ASCII
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <Label htmlFor="entrada">Entrada</Label>
          <Button
            type="button"
            variant="ghost"
            className="gap-1 has-[>svg]:px-2 [@media(scripting:none)]:hidden"
            disabled={!ready || !input}
            aria-label="Limpiar entrada"
            onClick={() => {
              setInput("");
              field.current?.focus();
            }}
          >
            <X aria-hidden /> Limpiar
          </Button>
        </div>
        <Textarea
          id="entrada"
          ref={field}
          readOnly={!ready || preserveReturns}
          rows={4}
          className="max-h-64 min-h-28 resize-y font-mono leading-relaxed [overflow-wrap:anywhere]"
          dir={format === "text" ? "auto" : "ltr"}
          value={input}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={
            preserveReturns ? "saltos-entrada" : error ? "error-entrada" : "ayuda-entrada"
          }
          onChange={(event) => setInput(event.currentTarget.value)}
        />
        {preserveReturns && (
          <div className="mt-2">
            <p id="saltos-entrada" role="status" className="text-sm">
              Este texto contiene retornos de carro (0D). Para conservar los bytes originales, edita
              en hexadecimal. Para editar aquí, cambia los saltos CR y CRLF a LF (0A).
            </p>
            <Button
              type="button"
              className="mt-2 min-h-11 h-auto whitespace-normal"
              variant="outline"
              onClick={() => {
                setInput(input.replace(/\r\n?/g, "\n"));
                field.current?.focus();
              }}
            >
              Cambiar a LF y editar
            </Button>
          </div>
        )}
        {error ? (
          <p role="alert" id="error-entrada" className="mt-2 text-destructive">
            {error}
          </p>
        ) : (
          <p id="ayuda-entrada" className="mt-2 text-muted-foreground">
            {formats[format].hint}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2 [@media(scripting:none)]:hidden">
          <span className="mr-1 text-muted-foreground">Ejemplos</span>
          {examples.map((example) => (
            <Button
              key={example.text}
              type="button"
              variant="outline"
              className="min-w-11 px-3"
              disabled={!ready}
              aria-label={`Usar ejemplo ${example.text} en ${example.encoding}`}
              onClick={() => loadExample(example)}
            >
              {example.text}
            </Button>
          ))}
        </div>
      </div>
      <section
        aria-labelledby="resultados"
        className="min-w-0 rounded-xl bg-muted px-4 py-4 sm:px-6 sm:py-5"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 id="resultados" className="bx-section-title">
            Resultados
          </h2>
          <span role="status" className="font-mono text-muted-foreground">
            {count !== null && `${count} ${count === 1 ? "byte" : "bytes"} · ${count * 8} bits`}
          </span>
        </div>
        {textFormats
          .filter((item) => item !== format)
          .map((item) => {
            const value = values?.[item] ?? "";
            const label = formats[item].label;
            return (
              <div key={item} className="border-t pb-3 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-x-1">
                  <span id={`label-${item}`} className="font-medium">
                    {label}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    className="gap-1.5 has-[>svg]:px-2 [@media(scripting:none)]:hidden"
                    aria-label={`Copiar ${label.toLowerCase()}`}
                    disabled={!ready || !value}
                    onClick={() => copyValue(value, label)}
                  >
                    <Copy aria-hidden /> Copiar
                  </Button>
                </div>
                <output
                  htmlFor="entrada"
                  aria-live="off"
                  aria-labelledby={`label-${item}`}
                  dir={item === "text" ? "auto" : "ltr"}
                  ref={observeOverflow}
                  className="block max-h-40 min-h-6 overflow-auto font-mono text-base font-medium whitespace-pre-wrap text-signal [overflow-wrap:anywhere] select-all"
                >
                  {value || "—"}
                </output>
                {item === "text" && value && /[\p{Cc}\p{Cf}]|^\s+$/u.test(value) && (
                  <p className="mt-1 text-muted-foreground">
                    Hay espacios o caracteres invisibles. Al copiar se conserva el texto original.
                  </p>
                )}
              </div>
            );
          })}
      </section>
    </div>
  );
}
