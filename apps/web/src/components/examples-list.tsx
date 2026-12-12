import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { decimalExample, initialWorkspace, type Workspace } from "@/lib/operations";

const examples = [
  ["Suma", initialWorkspace],
  ["Suma con negativos", decimalExample(12, -19, "+", "8.0")],
  ["Desbordamiento", decimalExample(45, 88, "+", "8.0")],
  ["Algoritmo de Booth", decimalExample(-18, 54, "×", "8.0")],
  ["Complemento a dos", decimalExample(-19.36, 0, "+", "8.8")],
  ["Suma con fracciones", decimalExample(14.017, 21.041, "+", "8.8")],
  ["Producto en punto fijo", decimalExample(-0.537, 25.147, "×", "8.8")],
  ["16 bits para enteros", decimalExample(1234.567, 0, "+", "16.8")],
  ["16 bits para fracciones", decimalExample(3.14159, 2.71828, "+", "16.16")],
] as const;

export function ExamplesList({ onLoadExample }: { onLoadExample: (state: Workspace) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" className="has-[>svg]:px-2 sm:has-[>svg]:px-3">
          Ejemplos <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        collisionPadding={12}
        className="w-72 max-w-[calc(100vw-1.5rem)]"
      >
        {examples.map(([name, example]) => (
          <DropdownMenuItem
            key={name}
            onSelect={() => onLoadExample(example)}
            className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1 rounded-lg px-3 py-2"
          >
            <span className="font-medium">{name}</span>
            <span className="row-span-2 font-mono text-muted-foreground">
              {example.format.name}
            </span>
            <span className="font-mono text-sm text-muted-foreground">
              {example.a.text} {example.operation}{" "}
              {example.b.text.startsWith("-") ? `(${example.b.text})` : example.b.text}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
