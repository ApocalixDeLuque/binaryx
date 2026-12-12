"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const themes = [
  { value: "light", label: "Tema claro", icon: Sun },
  { value: "dark", label: "Tema oscuro", icon: Moon },
  { value: "system", label: "Tema del sistema", icon: Monitor },
] as const;

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <ToggleGroup
      type="single"
      value={mounted ? (theme ?? "system") : "system"}
      onValueChange={(value) => {
        if (value) setTheme(value);
      }}
      aria-label="Tema"
      className="gap-0.5"
    >
      {themes.map(({ value, label, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={label}
          title={label}
          className="size-10 min-w-10 rounded-full p-0 text-muted-foreground first:rounded-l-full last:rounded-r-full hover:text-foreground data-[state=on]:bg-secondary data-[state=on]:text-foreground"
        >
          <Icon aria-hidden className="size-5" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export default ThemeSwitch;
