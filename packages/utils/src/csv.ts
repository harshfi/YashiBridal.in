const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

/**
 * Prevents spreadsheet formula injection (CSV/XLSX export protection) by prefixing
 * potentially executable cell values with an apostrophe, and escaping quotes.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (str.length > 0 && FORMULA_PREFIXES.some((prefix) => str.startsWith(prefix))) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSafeCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  const dataLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","));
  return [headerLine, ...dataLines].join("\r\n");
}

/**
 * Neutralizes leading formula characters on imported strings before persisting/displaying.
 */
export function stripDangerousFormulaPrefix(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("=") || trimmed.startsWith("@")) {
    return trimmed.replace(/^[=@]+/, "").trim();
  }
  return trimmed;
}
