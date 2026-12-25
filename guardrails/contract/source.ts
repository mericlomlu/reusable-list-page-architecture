import { createHash } from "node:crypto";

const BACKEND_REPOSITORY = "mericlomlu/reusable-list-page-backend";
const BACKEND_OPENAPI_PATH = "openapi/openapi.json";

const FIELD_CHECKS: Readonly<Record<string, (value: string) => boolean>> = {
  repository: (value) => value === BACKEND_REPOSITORY,
  commit: (value) => /^[0-9a-f]{40}$/.test(value),
  openapiPath: (value) => value === BACKEND_OPENAPI_PATH,
  sha256: (value) => /^[0-9a-f]{64}$/.test(value),
};

/** API-04: `contract/source.json` is well formed and pins these exact bytes. */
export function contractSourceProblems(
  source: unknown,
  openapi: Uint8Array,
): string[] {
  const fields = new Map<string, unknown>(Object.entries(source ?? {}));
  const malformed = Object.entries(FIELD_CHECKS)
    .filter(([name, isValid]) => {
      const value = fields.get(name);
      return typeof value !== "string" || !isValid(value);
    })
    .map(([name]) => `source.json: invalid ${name}`);
  const unknown = [...fields.keys()]
    .filter((name) => !Object.hasOwn(FIELD_CHECKS, name))
    .map((name) => `source.json: unknown field ${name}`);
  const actual = createHash("sha256").update(openapi).digest("hex");
  const mismatch =
    fields.get("sha256") === actual
      ? []
      : ["openapi.json does not match the SHA-256 in source.json"];
  return [...malformed, ...unknown, ...mismatch];
}
