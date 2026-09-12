import { isUsStateCode } from "@/lib/us-states";

/** 5-digit ZIP or ZIP+4 (12345 or 12345-6789). */
const ZIP_PATTERN = /^\d{5}(-\d{4})?$/;

export interface StructuredAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
}

export type AddressFieldErrors = Partial<
  Record<"line1" | "line2" | "city" | "state" | "zip", string>
>;

export function isValidZipCode(zip: string): boolean {
  return ZIP_PATTERN.test(zip.trim());
}

export function validateStructuredAddress(
  address: StructuredAddress
): AddressFieldErrors {
  const errors: AddressFieldErrors = {};
  const line1 = address.line1.trim();
  const city = address.city.trim();
  const state = address.state.trim().toUpperCase();
  const zip = address.zip.trim();

  if (!line1) {
    errors.line1 = "Address Line 1 is required.";
  }

  if (!city) {
    errors.city = "City is required.";
  }

  if (!state) {
    errors.state = "State is required.";
  } else if (!isUsStateCode(state)) {
    errors.state = "Select a valid US state or DC.";
  }

  if (!zip) {
    errors.zip = "ZIP Code is required.";
  } else if (!isValidZipCode(zip)) {
    errors.zip = "Enter a 5-digit ZIP or ZIP+4 (e.g. 12345 or 12345-6789).";
  }

  return errors;
}

/** Formats structured fields into a single multiline shipping address string. */
export function formatShippingAddress(address: StructuredAddress): string {
  const line1 = address.line1.trim();
  const line2 = address.line2?.trim() ?? "";
  const city = address.city.trim();
  const state = address.state.trim().toUpperCase();
  const zip = address.zip.trim();

  const street = line2 ? `${line1}\n${line2}` : line1;
  return `${street}\n${city}, ${state} ${zip}`;
}
