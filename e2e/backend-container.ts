import { execFileSync } from "node:child_process";
import { readVariable } from "./environment.ts";
import { isBackendUp, waitUntil } from "./http.ts";

const START_TIMEOUT_MS = 45_000;

function docker(action: "start" | "stop"): void {
  execFileSync("docker", [action, readVariable("E2E_BACKEND_CONTAINER")], {
    stdio: "ignore",
  });
}

/** Stops the real backend, so connections to it are refused. */
export function stopBackend(): void {
  docker("stop");
}

/** Starts the same container again and waits for its health check. */
export async function startBackend(): Promise<void> {
  docker("start");
  await waitUntil(
    "The backend",
    () => isBackendUp(readVariable("E2E_BACKEND_URL")),
    START_TIMEOUT_MS,
  );
}
