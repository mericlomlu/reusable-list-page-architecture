/**
 * The only reader of environment variables under e2e/: an explicit carve-out
 * from QUAL-05, enforced by `guardrails/environment.ts` and Biome. `e2e/run.ts`
 * sets these for Playwright; there is no default, so the suite never runs
 * against an unknown server.
 */
export type EndToEndVariable =
  | "E2E_BASE_URL"
  | "E2E_BACKEND_CONTAINER"
  | "E2E_BACKEND_URL";

export function readVariable(name: EndToEndVariable): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: run yarn test:e2e.`);
  return value;
}

/** This process's variables plus `extra`, for a child process. */
export function extendEnvironment(
  extra: Readonly<Record<string, string>>,
): NodeJS.ProcessEnv {
  return { ...process.env, ...extra };
}
