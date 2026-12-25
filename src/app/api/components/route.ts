import { COMPONENT_LIST_QUERY_CONFIG } from "../../../features/components-example/config.ts";
import { queryComponents } from "../../../features/components-example/query-service.ts";
import { parseDemoState } from "../../../features/list-page/demo-state.ts";
import { parseListQuery } from "../../../features/list-page/query-state.ts";

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const demoState = parseDemoState(searchParams);
    const query = parseListQuery(searchParams, COMPONENT_LIST_QUERY_CONFIG);
    return Response.json(await queryComponents(query, demoState));
  } catch {
    // The error is never read: its text could describe the backend (API-06).
    return Response.json(
      { error: "Failed to load components." },
      { status: 500 },
    );
  }
}
