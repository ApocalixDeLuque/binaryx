import { inputError } from "../utils/calculation-helpers";
import { binaryToDecimal } from "./to-decimal";

export { binaryToDecimal };

export function validateBinaryInput(input: string): { isValid: boolean; error?: string } {
  const error = inputError(input, "binary");
  return error ? { isValid: false, error } : { isValid: true };
}

export function calculateTwosComplement(binary: string): { unsigned: string; signed: string } {
  const result = binaryToDecimal(binary);
  return { unsigned: result.output, signed: result.signedResult ?? result.output };
}
