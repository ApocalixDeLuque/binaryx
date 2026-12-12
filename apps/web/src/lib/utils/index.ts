/**
 * Utility functions for conversions
 */

// Type definitions
export type {
  BaseType,
  ConversionResult,
  ConversionStep,
  ConversionOptions,
  BigNumberType,
} from "./conversion-types";

// Formatting utilities
export {
  formatWithGrouping,
  formatDisplayValue,
  cleanFormattedValue,
  formatDecimalOutput,
} from "./formatting-utils";

// Calculation helpers
export {
  MAX_CONVERSION_BITS,
  MAX_CONVERSION_DIGITS,
  calculateMinBits,
  getBaseName,
  getBaseNumber,
  validateInput,
  getValidationError,
} from "./calculation-helpers";
