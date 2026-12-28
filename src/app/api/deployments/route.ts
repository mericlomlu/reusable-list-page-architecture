import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { DEPLOYMENT_LIST_QUERY_CONFIG } from "@/features/deployments-example/config";
import { queryDeployments } from "@/features/deployments-example/query-service";
import { parseDemoState } from "@/features/list-page/demo-state";
import { parseListQuery } from "@/features/list-page/query-state";
import { listErrorResponse } from "@/lib/backend/error-response";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const demoState = parseDemoState(searchParams);
  const query = parseListQuery(searchParams, DEPLOYMENT_LIST_QUERY_CONFIG);

  try {
    const result = await queryDeployments(query, demoState);
    return NextResponse.json(result);
  } catch (error) {
    return listErrorResponse(error, "Failed to load deployments.");
  }
}
