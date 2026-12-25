import "server-only";

export type BackendErrorCode =
  | "BACKEND_NOT_CONFIGURED"
  | "BACKEND_TIMEOUT"
  | "BACKEND_UNREACHABLE"
  | "BACKEND_STATUS"
  | "BACKEND_INVALID_JSON"
  | "BACKEND_INVALID_ENVELOPE"
  | "BACKEND_INVALID_RECORD";

export interface RequestLogEntry {
  readonly requestId: string;
  readonly method: string;
  readonly routeTemplate: string;
  /** `null` when no response arrived. */
  readonly status: number | null;
  readonly durationMs: number;
  readonly errorCode?: BackendErrorCode;
}

export type LogWriter = (line: string, level: "info" | "error") => void;

const writeToStandardStreams: LogWriter = (line, level) => {
  const stream = level === "error" ? process.stderr : process.stdout;
  stream.write(line);
};

/**
 * One JSON line per backend request. Fields are copied by name, so nothing
 * else a caller holds can reach the log (API-08).
 */
export function logRequest(
  entry: RequestLogEntry,
  write: LogWriter = writeToStandardStreams,
): void {
  const { requestId, method, routeTemplate, status, durationMs, errorCode } =
    entry;
  const line = JSON.stringify({
    requestId,
    method,
    routeTemplate,
    status,
    durationMs,
    errorCode,
  });
  write(`${line}\n`, errorCode === undefined ? "info" : "error");
}
