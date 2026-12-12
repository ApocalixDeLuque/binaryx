"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeSwitch from "@/components/theme-switch";

const links = [
  { href: "/conversiones", label: "Conversiones" },
  { href: "/operaciones", label: "Operaciones" },
  { href: "/aprender", label: "Aprender" },
  { href: "/herramientas", label: "Herramientas" },
] as const;

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="@container border-b">
      <div className="bx-frame flex flex-wrap items-center justify-between gap-x-4 pt-1 @min-[46rem]:min-h-16 @min-[46rem]:flex-nowrap @min-[46rem]:py-2">
        <Link
          href="/"
          aria-label="Binaryx, inicio"
          aria-current={pathname === "/" ? "page" : undefined}
          className="-ml-2 inline-flex min-h-11 shrink-0 items-center rounded-md text-2xl font-semibold tracking-[-0.07em]"
        >
          <Image
            src="/favicon/favicon.svg"
            alt=""
            width={32}
            height={32}
            unoptimized
            className="dark:invert"
          />
          binaryx
        </Link>
        <nav
          aria-label="Principal"
          className="order-last grid grid-cols-1 @min-[16rem]:grid-cols-2 w-full justify-between gap-x-2 text-sm @min-[23rem]:flex @min-[23rem]:flex-wrap @min-[46rem]:order-none @min-[46rem]:w-auto @min-[46rem]:gap-x-6 @min-[48rem]:gap-x-8"
        >
          {links.map(({ href, label }) => {
            const current =
              pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "location" : undefined;
            return (
              <Link
                key={href}
                href={href}
                aria-current={current}
                className="inline-flex min-h-11 items-center rounded-sm @min-[16rem]:@max-[23rem]:even:justify-end font-medium text-foreground underline-offset-8 transition-colors hover:underline aria-[current]:text-foreground aria-[current]:underline aria-[current]:decoration-signal aria-[current]:decoration-2"
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <ThemeSwitch />
      </div>
    </header>
  );
}
