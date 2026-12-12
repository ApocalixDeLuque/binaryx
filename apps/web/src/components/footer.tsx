import Link from "next/link";

const repository = "https://github.com/ApocalixDeLuque/binaryx";
const revision = process.env.VERCEL_GIT_COMMIT_SHA;
const source = revision ? `${repository}/tree/${revision}` : repository;

const links = [
  { label: "Código fuente", href: source },
  { label: "Licencia AGPL-3.0", href: `${repository}/blob/main/LICENSE` },
  { label: "Documentación", href: `${repository}/blob/main/README.es.md` },
  { label: "Cómo contribuir", href: `${repository}/blob/main/CONTRIBUYENDO.md` },
  { label: "Reportar un error", href: `${repository}/issues/new?template=bug_report.yml` },
  { label: "Sugerir una mejora", href: `${repository}/issues/new?template=feature_request.yml` },
];

export default function Footer() {
  return (
    <footer className="@container border-t bg-muted">
      <div className="bx-frame flex flex-col gap-3 py-6 @min-[48rem]:flex-row @min-[48rem]:items-start @min-[48rem]:justify-between @min-[48rem]:gap-8 @min-[48rem]:py-8">
        <Link
          href="/"
          className="inline-flex min-h-11 w-fit items-center text-xl font-semibold tracking-tight"
        >
          binaryx
        </Link>
        <nav
          aria-label="Proyecto en GitHub"
          className="grid grid-cols-1 @min-[19rem]:grid-cols-2 gap-x-3 text-sm @min-[40rem]:grid-cols-3 @min-[40rem]:gap-x-8 @min-[64rem]:flex @min-[64rem]:flex-wrap @min-[64rem]:justify-end @min-[64rem]:gap-x-6"
        >
          {links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="inline-flex min-h-11 w-fit items-center text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
