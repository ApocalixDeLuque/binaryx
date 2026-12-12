import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function CalculatorHelp({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="link"
          className="gap-1 text-signal has-[>svg]:px-0"
        >
          {title} <ChevronDown aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={title}
        align="end"
        collisionPadding={12}
        className="max-h-[var(--radix-popover-content-available-height)] w-88 max-w-[calc(100vw-1.5rem)] space-y-3 overflow-y-auto text-sm leading-5 wrap-anywhere shadow-sm [&_strong]:font-semibold"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

export function CalculatorIntro({ hint, children }: { hint: string; children: ReactNode }) {
  return (
    <div className="mt-2 mb-3 flex flex-wrap items-center gap-x-3 text-sm print:hidden">
      <p className="min-w-32 flex-1 text-pretty text-muted-foreground">{hint}</p>
      {children}
    </div>
  );
}

export function LessonLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-10 items-center text-sm font-medium text-signal underline underline-offset-4 hover:text-foreground"
    >
      {children}
    </a>
  );
}
