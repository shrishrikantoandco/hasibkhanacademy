export function normalizePhone(value?: string | null) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("8801") && digits.length === 13) return `0${digits.slice(3)}`;
  if (digits.startsWith("1") && digits.length === 10) return `0${digits}`;
  if (digits.startsWith("01") && digits.length === 11) return digits;
  return digits.length >= 10 ? digits : null;
}

export function normalizeEmail(value?: string | null) {
  const email = String(value || "").trim().toLowerCase();
  return email && email.includes("@") ? email : null;
}

export function attemptIdentityWhere(phone?: string | null, email?: string | null) {
  const p = normalizePhone(phone);
  const e = normalizeEmail(email);
  const ors: any[] = [];
  if (p) ors.push({ candidatePhone: p, userId: null });
  if (e) ors.push({ candidateEmail: e, userId: null });
  return ors;
}
