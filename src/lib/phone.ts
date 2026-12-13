/**
 * Client mirror of the API's NormalizePhone (internal/module/user/normalize.go): accepts
 * Indonesian numbers written as 08…, 62… or +62… (spaces, dashes, dots and
 * parentheses allowed) and returns E.164 (+62…), or null when invalid.
 * The national number must be 8–12 digits and not start with 0.
 */
export function normalizeIndonesianPhone(raw: string): string | null {
  const s = raw.trim();
  if (!s || !/^\+?[\d\s\-.()]+$/.test(s)) return null;
  const plus = s.startsWith("+");
  const d = s.replace(/\D/g, "");
  let national: string;
  if (d.startsWith("62")) national = d.slice(2);
  else if (plus) return null;
  else if (d.startsWith("0")) national = d.slice(1);
  else return null;
  if (national.length < 8 || national.length > 12 || national.startsWith("0")) {
    return null;
  }
  return `+62${national}`;
}
