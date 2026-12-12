import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

type CalculatorProps = {
  children: (params: Pick<URLSearchParams, "get" | "toString">) => ReactNode;
};

function LinkedCalculator({ children }: CalculatorProps) {
  const params = useSearchParams();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div inert={!ready} aria-hidden={!ready}>
      {children(params)}
    </div>
  );
}

export function CalculatorWithQuery({ children }: CalculatorProps) {
  return (
    <div className="[@media(scripting:none)]:hidden">
      <Suspense
        fallback={
          <div inert aria-hidden="true">
            {/* Shared links reserve the same space without flashing the default answer. */}
            <script>{`if (location.search) document.currentScript.parentElement.style.visibility = "hidden"`}</script>
            {children(new URLSearchParams())}
          </div>
        }
      >
        <LinkedCalculator>{children}</LinkedCalculator>
      </Suspense>
    </div>
  );
}
