import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

export interface NormalizedPhoneResult {
  valid: boolean;
  e164: string | null;
  country: string | null;
  nationalNumber: string | null;
  error?: string;
}

/**
 * Normalizes phone numbers to E.164 format, defaulting to India (+91) for 10-digit
 * or national-format numbers.
 */
export function normalizePhoneE164(
  rawInput: string,
  defaultCountry: CountryCode = "IN"
): NormalizedPhoneResult {
  const cleaned = rawInput.trim();
  if (!cleaned) {
    return {
      valid: false,
      e164: null,
      country: null,
      nationalNumber: null,
      error: "Phone number is empty",
    };
  }

  // Strip common formatting punctuation while preserving leading +
  const compact = cleaned.replace(/[\s\-().]/g, "");
  const parsed = parsePhoneNumberFromString(compact, defaultCountry);

  if (!parsed || !parsed.isValid()) {
    return {
      valid: false,
      e164: null,
      country: parsed?.country ?? null,
      nationalNumber: null,
      error: "Invalid phone number for E.164 normalization",
    };
  }

  return {
    valid: true,
    e164: parsed.number,
    country: parsed.country ?? defaultCountry,
    nationalNumber: parsed.nationalNumber,
  };
}

export function isValidWhatsAppBusinessNumber(phone: string): boolean {
  const trimmed = phone.trim();
  if (!trimmed.startsWith("+")) return false;
  return normalizePhoneE164(trimmed).valid;
}
