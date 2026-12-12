import { inputError } from "../utils/calculation-helpers";

export { decimalToBinary } from "./from-decimal";

export function validateDecimalInput(input: string): { isValid: boolean; error?: string } {
  const error = inputError(input, "decimal");
  return error ? { isValid: false, error } : { isValid: true };
}
