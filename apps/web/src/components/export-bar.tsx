import { useState } from "react";
import {
  Binary,
  ChevronDown,
  Code,
  Copy,
  FileText,
  Link2,
  Printer,
  Share2,
  Table,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { operationLink, resultDecimal, type Calculation, type Workspace } from "@/lib/operations";
import { binarySummary, csvSummary, jsonSummary, textSummary } from "@/lib/operations-export";

interface ExportBarProps {
  data: Calculation | null;
  state: Workspace;
}

export function ExportBar({ data, state }: ExportBarProps) {
  const [fallback, setFallback] = useState("");
  const link = () => operationLink(window.location.href, state);

  async function copy(text: string, success: string) {
    setFallback("");
    try {
      await navigator.clipboard.writeText(text);
      toast.success(success);
    } catch {
      setFallback(text);
    }
  }

  async function share() {
    if (!data) return;
    setFallback("");
    if (!navigator.share) return copy(link(), "Enlace copiado");
    try {
      await navigator.share({
        title: "Operaciones binarias",
        text: textSummary(data, state),
        url: link(),
      });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        toast.error("No se pudo compartir. Usa la opción de copiar enlace.");
      }
    }
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button
        type="button"
        aria-label="Copiar resultado decimal"
        disabled={!data}
        onClick={() => data && copy(resultDecimal(data), "Resultado copiado")}
      >
        <Copy aria-hidden /> Copiar
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" disabled={!data}>
            Exportar <ChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        {data && (
          <DropdownMenuContent
            align="end"
            collisionPadding={12}
            className="rounded-lg [&_[role=menuitem]]:min-h-11"
          >
            <DropdownMenuItem onSelect={() => copy(textSummary(data, state), "Resumen copiado")}>
              <FileText aria-hidden /> Copiar resumen
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => copy(binarySummary(data), "Binarios copiados")}>
              <Binary aria-hidden /> Copiar solo binarios
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => copy(jsonSummary(data, state), "JSON copiado")}>
              <Code aria-hidden /> Copiar JSON
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => copy(csvSummary(data, state), "Tabla copiada como CSV")}
            >
              <Table aria-hidden /> Copiar tabla CSV
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => copy(link(), "Enlace copiado")}>
              <Link2 aria-hidden /> Copiar enlace
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={share}>
              <Share2 aria-hidden /> Compartir
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => window.setTimeout(() => window.print(), 0)}>
              <Printer aria-hidden /> Imprimir o guardar PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        )}
      </DropdownMenu>
      {fallback && (
        <div className="w-full space-y-2">
          <Label htmlFor="manual-copy" role="alert" className="leading-5">
            No se pudo copiar. Selecciona y copia el texto.
          </Label>
          <Textarea
            id="manual-copy"
            readOnly
            value={fallback}
            onFocus={(e) => e.target.select()}
            className="max-h-48 font-mono [overflow-wrap:anywhere]"
          />
        </div>
      )}
    </div>
  );
}
