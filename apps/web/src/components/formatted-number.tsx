import {
  cleanFormattedValue,
  formatDisplayValue,
  formatWithGrouping,
  getBaseNumber,
  type BaseType,
} from "@/lib/base-conversions";

interface FormattedNumberProps {
  value: string;
  base: BaseType;
  grouped?: boolean;
  className?: string;
}

export function displayNumber(value: string, base: BaseType, grouped = true): string {
  if (!grouped) return cleanFormattedValue(value);
  return base === "decimal" ? formatWithGrouping(value, base) : formatDisplayValue(value, base);
}

export function FormattedNumber({ value, base, grouped, className }: FormattedNumberProps) {
  return <span className={className}>{displayNumber(value, base, grouped)}</span>;
}

export function NumberWithBase({ signed, ...number }: FormattedNumberProps & { signed: boolean }) {
  return (
    <>
      <FormattedNumber {...number} />
      <sub>
        {getBaseNumber(number.base)}
        {signed && number.base !== "decimal" && ", C2"}
      </sub>
    </>
  );
}
