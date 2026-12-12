import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function ToolHeading({ title }: { title: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6">
      <h1 className="bx-title">{title}</h1>
      <Link
        href="/herramientas"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-signal underline underline-offset-4 hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Todas las herramientas
      </Link>
    </div>
  );
}
