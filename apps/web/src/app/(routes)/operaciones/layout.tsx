import type { ReactNode } from "react";
import { StructuredData } from "@/components/structured-data";
import { pageMetadata } from "@/lib/seo";

const tool = {
  href: "/operaciones",
  name: "Operaciones binarias",
  description:
    "Suma números binarios y multiplica con el algoritmo de Booth o en punto fijo. Revisa los acarreos, el signo y el desbordamiento paso a paso.",
};

export const metadata = pageMetadata(
  tool.href,
  "Calculadora de operaciones binarias",
  tool.description,
);

export default function OperationsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <StructuredData type="WebApplication" {...tool} />
    </>
  );
}
