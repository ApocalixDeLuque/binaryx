"use client";

import type { ReactNode } from "react";
import { observeOverflow } from "@/components/results/scroll-region";
import { Table } from "@/components/ui/table";

export function LessonTable({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Table
      className="caption-top"
      containerProps={{
        role: "region",
        "aria-label": name,
        ref: observeOverflow,
        className: "mt-5 focus-visible:outline-2 focus-visible:outline-ring",
      }}
    >
      {children}
    </Table>
  );
}
