/** Checks for fields of parsed JSON, whose declared type proves nothing. */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isText(value: unknown): boolean {
  return typeof value === "string" && value !== "";
}

export function isOneOf(value: unknown, allowed: readonly string[]): boolean {
  return typeof value === "string" && allowed.includes(value);
}

/**
 * True for a `YYYY-MM-DD` day that exists. `Date.parse` alone rolls
 * 2026-02-31 over into March, so the parsed day must print as the input.
 */
export function isCalendarDate(value: unknown): boolean {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const time = Date.parse(value);
  return (
    !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}
