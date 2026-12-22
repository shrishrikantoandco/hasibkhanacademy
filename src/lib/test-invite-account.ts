import crypto from "crypto";

// Unambiguous characters (no 0/O/1/I/l) so students can read/type easily
const TEMP_PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a readable, cryptographically random batch temporary password
 * (e.g. "HKA-7K4M9P").
 */
export function generateBatchTempPassword(length = 6): string {
  let suffix = "";
  for (let i = 0; i < length; i++) {
    suffix += TEMP_PASSWORD_ALPHABET[crypto.randomInt(0, TEMP_PASSWORD_ALPHABET.length)];
  }
  return `HKA-${suffix}`;
}

/**
 * Derives a friendly display name from an email address local part.
 * e.g. "rahim.ahmed_2026@gmail.com" -> "Rahim Ahmed"
 */
export function deriveNameFromEmail(email: string): string {
  const local = String(email || "").split("@")[0] || "";
  const cleaned = local
    .replace(/[._+-]+/g, " ")
    .replace(/\d+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Student";
  return cleaned
    .split(" ")
    .slice(0, 4)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
