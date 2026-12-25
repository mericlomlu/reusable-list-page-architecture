import "server-only";

const NAME = "BACKEND_API_URL";

/**
 * Validates the backend origin and drops trailing slashes. Messages name the
 * variable but never its value, which could hold a credential.
 */
export function parseBackendApiUrl(value: string | undefined): string {
  const text = value?.trim() ?? "";
  if (text === "") throw new Error(`${NAME} is not set.`);
  if (!URL.canParse(text)) throw new Error(`${NAME} is not a valid URL.`);
  const url = new URL(text);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${NAME} must use http or https.`);
  }
  if (url.username !== "" || url.password !== "") {
    throw new Error(`${NAME} must not contain credentials.`);
  }
  if (/[?#]/.test(text)) {
    throw new Error(`${NAME} must not contain a query or fragment.`);
  }
  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}

/**
 * Read on every call, not at module load, so a build needs no backend while a
 * query without one fails. There is no default to fall back to (QUAL-05).
 */
export function getBackendApiUrl(): string {
  return parseBackendApiUrl(process.env.BACKEND_API_URL);
}
