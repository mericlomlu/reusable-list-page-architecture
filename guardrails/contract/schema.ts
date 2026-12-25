import openapiTS, { astToString, COMMENT_HEADER } from "openapi-typescript";
import { readRepositoryFile } from "../repository.ts";

export const OPENAPI_PATH = "contract/openapi.json";
export const SCHEMA_PATH = "src/lib/api-contract/schema.d.ts";

/** The generated types for the pinned contract, as `openapi-typescript` prints them. */
export async function renderSchema(): Promise<string> {
  const nodes = await openapiTS(readRepositoryFile(OPENAPI_PATH));
  return `${COMMENT_HEADER}${astToString(nodes)}`;
}
