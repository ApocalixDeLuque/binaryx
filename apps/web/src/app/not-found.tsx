import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="bx-page">
      <h1 className="bx-title">No encontramos esta página</h1>
      <p className="mt-3 text-base text-muted-foreground">
        Revisa la dirección o elige una herramienta.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/conversiones">Conversiones</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/operaciones">Operaciones</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/aprender">Aprender</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/herramientas">Herramientas</Link>
        </Button>
      </div>
    </main>
  );
}
