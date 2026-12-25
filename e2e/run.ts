import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  closeSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { extendEnvironment } from "./environment.ts";
import { isBackendUp, isServing, waitUntil } from "./http.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const BACKEND = path.resolve(ROOT, "../reusable-list-page-backend");
const COMPOSE_FILE = path.join(ROOT, "e2e/docker-compose.yml");
const START_TIMEOUT_MS = 90_000;

const resolvePackageFile = createRequire(import.meta.url).resolve;
const NEXT = resolvePackageFile("next/dist/bin/next");
const PLAYWRIGHT = resolvePackageFile("@playwright/test/cli");

interface ContractSource {
  readonly commit: string;
  readonly openapiPath: string;
  readonly sha256: string;
}

function step(message: string): void {
  process.stdout.write(`\n[e2e] ${message}\n`);
}

function backendGit(...args: string[]): string {
  return execFileSync("git", ["-C", BACKEND, ...args], {
    encoding: "utf8",
  }).trim();
}

/** Fails unless the sibling checkout is exactly the pinned backend. */
function verifyBackendCheckout(): string {
  const source: ContractSource = JSON.parse(
    readFileSync(path.join(ROOT, "contract/source.json"), "utf8"),
  );
  let head: string;
  try {
    head = backendGit("rev-parse", "HEAD");
  } catch {
    throw new Error("../reusable-list-page-backend is not a Git checkout.");
  }
  if (head !== source.commit) {
    throw new Error(
      `../reusable-list-page-backend is at ${head}, but contract/source.json pins ${source.commit}.`,
    );
  }
  if (backendGit("status", "--porcelain") !== "") {
    throw new Error("../reusable-list-page-backend has uncommitted changes.");
  }
  const openapi = readFileSync(path.join(BACKEND, source.openapiPath));
  if (createHash("sha256").update(openapi).digest("hex") !== source.sha256) {
    throw new Error("The backend's OpenAPI file differs from the pinned one.");
  }
  return head;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() =>
        typeof address === "object" && address
          ? resolve(address.port)
          : reject(new Error("No free port.")),
      );
    });
  });
}

/** Runs a command to its end; `input` goes to its standard input. */
function run(
  name: string,
  command: string,
  args: readonly string[],
  env: NodeJS.ProcessEnv,
  input?: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      env,
      stdio: [input === undefined ? "ignore" : "pipe", "inherit", "inherit"],
    });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${name} failed.`)),
    );
    child.stdin?.end(input);
  });
}

class Stack {
  readonly #backendPort: number;
  readonly #environment: NodeJS.ProcessEnv;
  readonly #passwords = {
    admin: randomBytes(16).toString("hex"),
    migration: randomBytes(16).toString("hex"),
    runtime: randomBytes(16).toString("hex"),
  };
  readonly #compose: readonly string[];

  constructor(backendPort: number) {
    this.#backendPort = backendPort;
    this.#compose = [
      "compose",
      "--file",
      COMPOSE_FILE,
      "--project-name",
      `listpage-e2e-${process.pid}`,
    ];
    this.#environment = extendEnvironment({
      E2E_ADMIN_PASSWORD: this.#passwords.admin,
      E2E_MIGRATION_PASSWORD: this.#passwords.migration,
      E2E_RUNTIME_PASSWORD: this.#passwords.runtime,
      E2E_BACKEND_PORT: String(backendPort),
      E2E_BACKEND_REPOSITORY: BACKEND,
    });
  }

  get backendUrl(): string {
    return `http://127.0.0.1:${this.#backendPort}`;
  }

  #run(args: readonly string[], input?: string): Promise<void> {
    return run(
      `docker compose ${args[0]}`,
      "docker",
      [...this.#compose, ...args],
      this.#environment,
      input,
    );
  }

  #read(...args: string[]): string {
    return execFileSync("docker", [...this.#compose, ...args], {
      env: this.#environment,
      encoding: "utf8",
    }).trim();
  }

  #sql(statements: string): Promise<void> {
    const psql = "psql --username postgres --dbname listpage --quiet";
    return this.#run(
      [
        "exec",
        "--no-TTY",
        "postgres",
        ...psql.split(" "),
        "--set",
        "ON_ERROR_STOP=1",
      ],
      statements,
    );
  }

  /** Follows the backend's container-smoke.sh; returns the container ID. */
  async start(): Promise<string> {
    try {
      return await this.#start();
    } catch (error) {
      // Best effort: the original failure is the one to report.
      await this.#run(["logs", "--tail", "50"]).catch(() => {});
      throw error;
    }
  }

  async #start(): Promise<string> {
    await this.#run(["build", "backend"]);
    await this.#run(["up", "--detach", "--wait", "postgres"]);
    await this.#sql(`
      CREATE ROLE listpage_migration LOGIN PASSWORD '${this.#passwords.migration}';
      GRANT CONNECT ON DATABASE listpage TO listpage_migration;
      GRANT USAGE, CREATE ON SCHEMA public TO listpage_migration;
      CREATE ROLE listpage_runtime LOGIN PASSWORD '${this.#passwords.runtime}';
    `);
    await this.#run(["run", "--rm", "--no-deps", "migrate"]);
    await this.#sql(
      readFileSync(path.join(BACKEND, "db/roles/runtime-role.sql"), "utf8"),
    );
    await this.#run(["up", "--detach", "--no-deps", "backend"]);
    if (this.#read("exec", "--no-TTY", "backend", "id", "-u") === "0") {
      throw new Error("The backend container runs as root.");
    }
    await waitUntil(
      "The backend",
      () => isBackendUp(this.backendUrl),
      START_TIMEOUT_MS,
    );
    return this.#read("ps", "--quiet", "backend");
  }

  stop(): Promise<void> {
    return this.#run([
      "down",
      "--volumes",
      "--remove-orphans",
      "--rmi",
      "local",
      "--timeout",
      "5",
    ]);
  }
}

async function stopProcess(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolve) => child.once("exit", resolve));
  child.kill();
  await exited;
}

/** Builds without a backend URL, as the frontend's CI does. */
function buildFrontend(): Promise<void> {
  // Blank counts as unset, and hides any value from a local .env file.
  const unset = extendEnvironment({ BACKEND_API_URL: "" });
  return run("next build", process.execPath, [NEXT, "build"], unset);
}

/** Serves the production build against the live backend during `use`. */
async function withFrontend(
  backendUrl: string,
  use: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const port = await freePort();
  const logs = mkdtempSync(path.join(tmpdir(), "listpage-e2e-"));
  const logFile = path.join(logs, "next.log");
  const log = openSync(logFile, "w");
  const server = spawn(
    process.execPath,
    [NEXT, "start", "--hostname", "127.0.0.1", "--port", String(port)],
    {
      cwd: ROOT,
      env: extendEnvironment({ BACKEND_API_URL: backendUrl }),
      stdio: ["ignore", log, log],
    },
  );
  try {
    const baseUrl = `http://127.0.0.1:${port}`;
    await waitUntil("Next.js", () => isServing(`${baseUrl}/en`), 30_000);
    await use(baseUrl);
  } catch (error) {
    process.stderr.write(readFileSync(logFile, "utf8").slice(-8000));
    throw error;
  } finally {
    await stopProcess(server);
    closeSync(log);
    rmSync(logs, { recursive: true, force: true });
  }
}

async function main(playwrightArgs: readonly string[]): Promise<void> {
  step(`Backend checkout is at ${verifyBackendCheckout()}`);
  const stack = new Stack(await freePort());
  try {
    step("Building the frontend and starting PostgreSQL and the backend");
    // Both end before a failure is thrown, so the cleanup races with neither.
    const [build, start] = await Promise.allSettled([
      buildFrontend(),
      stack.start(),
    ]);
    if (build.status === "rejected") throw build.reason;
    if (start.status === "rejected") throw start.reason;
    const container = start.value;
    await withFrontend(stack.backendUrl, (baseUrl) => {
      step("Running Playwright");
      return run(
        "Playwright",
        process.execPath,
        [PLAYWRIGHT, "test", ...playwrightArgs],
        extendEnvironment({
          E2E_BASE_URL: baseUrl,
          E2E_BACKEND_CONTAINER: container,
          E2E_BACKEND_URL: stack.backendUrl,
        }),
      );
    });
  } finally {
    step("Removing the containers");
    await stack.stop();
  }
}

// Ctrl+C also reaches the child processes. The running step then fails, and
// the `finally` blocks above clean up.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    process.exitCode = 1;
  });
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown failure.";
  process.stderr.write(`\n[e2e] ${message}\n`);
  process.exitCode = 1;
}
