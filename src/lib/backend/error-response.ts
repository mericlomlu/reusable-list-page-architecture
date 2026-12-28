import { NextResponse } from "next/server";
import { BackendError } from "@/lib/backend/fetch-list";

/** Logs a failed list query and turns it into the API route's response. */
export function listErrorResponse(error: unknown, message: string) {
  console.error(error);
  const status = error instanceof BackendError ? error.status : 500;
  return NextResponse.json({ error: message }, { status });
}
