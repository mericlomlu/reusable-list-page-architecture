import { NextResponse } from "next/server";
import {
  ISSUE_PAGE_SIZE,
  isIssueStatus,
} from "@/features/issues-example/config";
import { simulateLatency } from "@/features/list-page/demo-state";

const BULK_LATENCY_MS = 400;

interface BulkStatusRequestBody {
  readonly ids?: unknown;
  readonly status?: unknown;
  readonly demoState?: unknown;
}

/** Selection covers one page at most, so a longer list is not a real request. */
function isIdList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= ISSUE_PAGE_SIZE &&
    value.every((id) => typeof id === "string" && id !== "")
  );
}

/**
 * Demo-only bulk status update. Nothing is persisted — a successful response
 * only tells the client which IDs to reflect locally until the list is
 * refetched, unchanged, from the backend.
 */
export async function POST(request: Request) {
  const body = (await request
    .json()
    .catch(() => null)) as BulkStatusRequestBody | null;

  if (!isIdList(body?.ids) || !isIssueStatus(body.status)) {
    return NextResponse.json({ code: "invalid_request" }, { status: 400 });
  }

  await simulateLatency(BULK_LATENCY_MS);

  if (body.demoState === "error") {
    return NextResponse.json({ code: "bulk_failed" }, { status: 500 });
  }

  return NextResponse.json({ updatedIds: body.ids });
}
