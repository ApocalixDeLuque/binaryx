import { Fragment } from "react";
import { observeOverflow } from "@/components/results/scroll-region";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ConversionStep } from "@/lib/base-conversions";
import { cn } from "@/lib/utils";

interface StepTableProps {
  title: string;
  steps: ConversionStep[];
  columns: [string, string, string?];
  separateOperation?: boolean;
  fractionStart?: number;
}

function Operation({ step }: { step: ConversionStep }) {
  const [operation, exponent] = step.operation.split("^");
  return (
    <>
      {step.input} {operation}
      {exponent && <sup>{exponent}</sup>}
    </>
  );
}

export function StepTable({
  title,
  steps,
  columns,
  separateOperation,
  fractionStart,
}: StepTableProps) {
  return (
    <Table
      aria-label={title}
      className="[&_td]:py-1.5 [&_th]:h-9"
      containerProps={{
        ref: observeOverflow,
        role: "region",
        "aria-label": title,
        className: "mt-3 min-w-0 max-h-96",
      }}
    >
      <TableHeader className="sticky top-0 z-10 bg-muted">
        <TableRow>
          {columns.map((name, index) => (
            <TableHead scope="col" key={name} className={cn("px-3", index > 0 && "text-right")}>
              {name}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {steps.map((step, index) => (
          <Fragment key={step.step}>
            {index === fractionStart && (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="px-3 font-medium text-muted-foreground"
                >
                  Parte fraccionaria
                </TableCell>
              </TableRow>
            )}
            <TableRow className="font-mono">
              <TableCell className="px-3">
                {separateOperation ? step.input : <Operation step={step} />}
              </TableCell>
              {separateOperation && columns.length === 3 && (
                <TableCell className="px-3 text-right font-sans text-muted-foreground">
                  {step.operation}
                </TableCell>
              )}
              <TableCell
                className={cn("px-3 text-right", step.remainder === undefined && "text-signal")}
              >
                {step.output}
              </TableCell>
              {step.remainder !== undefined && (
                <TableCell className="px-3 text-right font-medium text-signal">
                  {step.remainder}
                </TableCell>
              )}
            </TableRow>
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}
