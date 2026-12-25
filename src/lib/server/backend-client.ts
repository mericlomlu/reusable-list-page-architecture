import "server-only";
import createClient from "openapi-fetch";
import type {
  components,
  operations,
  paths,
} from "../api-contract/schema.d.ts";
import { getBackendApiUrl } from "./env.ts";
import { type BackendErrorCode, type LogWriter, logRequest } from "./log.ts";

const COMPONENTS_ROUTE = "/api/v1/components";
const TIMEOUT_MS = 5000;

export type ComponentsPage =
  components["schemas"]["PageResponseComponentResponse"];
export type ComponentsPageQuery = NonNullable<
  operations["listComponents"]["parameters"]["query"]
>;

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

/** Checks the envelope only; `backend-mapping.ts` checks each record. */
function isPageEnvelope(value: unknown): value is ComponentsPage {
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
 * Loads one page of components. Every failure is logged and thrown: there is
 * no retry, no cached copy and no substitute result (API-07).
 */
export async function fetchComponentsPage(
  query: ComponentsPageQuery,
  options: BackendClientOptions = {},
): Promise<ComponentsPage> {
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
        routeTemplate: COMPONENTS_ROUTE,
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
  const result = await client
    .GET(COMPONENTS_ROUTE, {
      params: { query },
      headers: { "X-Request-Id": requestId },
      cache: "no-store",
      // A redirect is a non-2xx answer, not a reason to call another address.
      redirect: "manual",
      signal,
    })
    .catch((error: unknown) => {
      throw fail(transportErrorCode(error, signal));
    });

  if (!result.response.ok) throw fail("BACKEND_STATUS");
  if (!isPageEnvelope(result.data)) throw fail("BACKEND_INVALID_ENVELOPE");
  log();
  return result.data;
}
