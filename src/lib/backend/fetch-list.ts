import type { PaginatedResult } from "@/features/list-page/types";

const REQUEST_TIMEOUT_MS = 45_000;
const RETRY_DELAY_MS = 1000;

function isListPage(value: unknown): value is PaginatedResult<unknown> {
  if (typeof value !== "object" || value === null) return false;
  const { records, total, page } = value as Record<string, unknown>;
  return (
    Array.isArray(records) && Number.isInteger(total) && Number.isInteger(page)
  );
}

/**
 * Requests one list page. The host may answer 502 while it wakes the backend,
 * so that status alone is retried, once. Both attempts share one time limit.
 */
export async function fetchListPage(
  name: string,
  params: URLSearchParams,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<PaginatedResult<unknown>> {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const url = new URL(
      `/api/v1/${name}?${params}`,
      process.env.BACKEND_API_URL,
    );
    let response = await fetch(url, { cache: "no-store", signal });
    if (response.status === 502) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      response = await fetch(url, { cache: "no-store", signal });
    }
    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}.`);
    }
    const body: unknown = await response.json();
    if (!isListPage(body)) {
      throw new Error("Backend responded with an unexpected body.");
    }
    return body;
  } catch (cause) {
    throw new Error(`Failed to load ${name}.`, { cause });
  }
}
