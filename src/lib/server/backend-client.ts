import "server-only";
import createClient, { type Client } from "openapi-fetch";
import type {
  components,
  operations,
  paths,
} from "../api-contract/schema.d.ts";
import { getBackendApiUrl } from "./env.ts";
import { type BackendErrorCode, type LogWriter, logRequest } from "./log.ts";

const COMPONENTS_ROUTE = "/api/v1/components";
const ISSUES_ROUTE = "/api/v1/issues";
const TIMEOUT_MS = 5000;

type ComponentResponse = components["schemas"]["ComponentResponse"];
type IssueResponse = components["schemas"]["IssueResponse"];

export type ComponentsPageQuery = NonNullable<
  operations["listComponents"]["parameters"]["query"]
>;
export type IssuesPageQuery = NonNullable<
  operations["listIssues"]["parameters"]["query"]
>;

/** The backend's page envelope (API-01). */
export interface BackendPage<TRecord> {
  readonly records: TRecord[];
  readonly total: number;
  readonly page: number;
}

/** Replaceable in unit tests; production code passes none of these. */
export interface BackendClientOptions {
  readonly getBaseUrl?: () => string;
  readonly fetch?: (request: Request) => Promise<Response>;
  readonly timeoutMs?: number;
  readonly writeLog?: LogWriter;
}

/**
 * Carries a fixed code only. It has no `cause` on purpose: Next.js prints the
 * cause of a server error, and that would log the backend URL (API-08).
 */
export class BackendError extends Error {
  readonly code: BackendErrorCode;

  constructor(code: BackendErrorCode) {
    super(`The backend request failed (${code}).`);
    this.name = "BackendError";
    this.code = code;
  }
}

/** What every request shares; each domain adds its route and query. */
interface RequestInitBase {
  readonly headers: { readonly "X-Request-Id": string };
  readonly cache: "no-store";
  readonly redirect: "manual";
  readonly signal: AbortSignal;
}

interface PageRequest<TResponse, TRecord> {
  readonly route: keyof paths;
  readonly get: (
    client: Client<paths>,
    init: RequestInitBase,
  ) => Promise<{
    readonly data?: BackendPage<TResponse>;
    readonly response: Response;
  }>;
  readonly toRecord: (response: TResponse) => TRecord;
}

/** Checks the envelope only; `toRecord` checks each record. */
function isPageEnvelope(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const { records, total, page } = value as Record<string, unknown>;
  return (
    Array.isArray(records) &&
    Number.isSafeInteger(total) &&
    Number(total) >= 0 &&
    Number.isSafeInteger(page) &&
    Number(page) >= 1
  );
}

function transportErrorCode(
  error: unknown,
  signal: AbortSignal,
): BackendErrorCode {
  if (signal.aborted) return "BACKEND_TIMEOUT";
  return error instanceof SyntaxError
    ? "BACKEND_INVALID_JSON"
    : "BACKEND_UNREACHABLE";
}

/**
 * Loads and maps one page. Every request writes one log entry, after its
 * records are mapped, and every failure is thrown: there is no retry, no
 * cached copy and no substitute result (API-07).
 */
async function fetchPage<TResponse, TRecord>(
  { route, get, toRecord }: PageRequest<TResponse, TRecord>,
  options: BackendClientOptions,
): Promise<BackendPage<TRecord>> {
  const {
    getBaseUrl = getBackendApiUrl,
    fetch: send = globalThis.fetch,
    timeoutMs = TIMEOUT_MS,
    writeLog,
  } = options;
  const requestId = crypto.randomUUID();
  const startedAt = performance.now();
  let status: number | null = null;

  const log = (errorCode?: BackendErrorCode): void =>
    logRequest(
      {
        requestId,
        method: "GET",
        routeTemplate: route,
        status,
        durationMs: Math.round(performance.now() - startedAt),
        errorCode,
      },
      writeLog,
    );
  const fail = (code: BackendErrorCode): BackendError => {
    log(code);
    return new BackendError(code);
  };

  let baseUrl: string;
  try {
    baseUrl = getBaseUrl();
  } catch (error) {
    log("BACKEND_NOT_CONFIGURED");
    throw error;
  }

  const client = createClient<paths>({
    baseUrl,
    fetch: async (request) => {
      const response = await send(request);
      status = response.status;
      return response;
    },
  });
  const signal = AbortSignal.timeout(timeoutMs);
  const { data, response } = await get(client, {
    headers: { "X-Request-Id": requestId },
    cache: "no-store",
    // A redirect is a non-2xx answer, not a reason to call another address.
    redirect: "manual",
    signal,
  }).catch((error: unknown) => {
    throw fail(transportErrorCode(error, signal));
  });

  if (!response.ok) throw fail("BACKEND_STATUS");
  if (!data || !isPageEnvelope(data)) throw fail("BACKEND_INVALID_ENVELOPE");

  let records: TRecord[];
  try {
    records = data.records.map((record) => toRecord(record));
  } catch {
    // The mapper's error is never read: it could quote the record (API-08).
    throw fail("BACKEND_INVALID_RECORD");
  }
  log();
  return { records, total: data.total, page: data.page };
}

/** Loads one page of components; `toRecord` throws on a malformed one. */
export function fetchComponentsPage<TRecord>(
  query: ComponentsPageQuery,
  toRecord: (response: ComponentResponse) => TRecord,
  options: BackendClientOptions = {},
): Promise<BackendPage<TRecord>> {
  return fetchPage(
    {
      route: COMPONENTS_ROUTE,
      get: (client, init) =>
        client.GET(COMPONENTS_ROUTE, { ...init, params: { query } }),
      toRecord,
    },
    options,
  );
}

/** Loads one page of issues; `toRecord` throws on a malformed one. */
export function fetchIssuesPage<TRecord>(
  query: IssuesPageQuery,
  toRecord: (response: IssueResponse) => TRecord,
  options: BackendClientOptions = {},
): Promise<BackendPage<TRecord>> {
  return fetchPage(
    {
      route: ISSUES_ROUTE,
      get: (client, init) =>
        client.GET(ISSUES_ROUTE, { ...init, params: { query } }),
      toRecord,
    },
    options,
  );
}
