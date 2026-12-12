import type { ReactNode } from "react";
import { Table } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export function OperationsTable({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Table
      aria-label={label}
      containerProps={{
        role: "region",
        "aria-label": label,
        tabIndex: 0,
        className:
          "max-h-96 min-w-0 rounded-lg border focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
      }}
      className={cn(
        "border-collapse whitespace-nowrap text-left [&_th]:px-3 [&_th]:py-1.5 [&_th]:font-medium [&_td]:px-3 [&_td]:py-1.5 [&_td]:font-mono [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-muted [&_tbody_tr+tr]:border-t",
        className,
      )}
    >
      {children}
    </Table>
  );
}
