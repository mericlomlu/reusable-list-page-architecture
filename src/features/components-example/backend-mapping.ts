import type { components } from "../../lib/api-contract/schema.d.ts";
import { isCalendarDate, isOneOf, isText } from "../../lib/json-fields.ts";
import { CATEGORY_VALUES, FRAMEWORK_VALUES, STATUS_VALUES } from "./config.ts";
import type { ComponentRecord } from "./types.ts";

type ComponentResponse = components["schemas"]["ComponentResponse"];

/** The generated type is a promise, not a check: this reads real JSON. */
function isWellFormed(response: ComponentResponse | null): boolean {
  return (
    isText(response?.id) &&
    isText(response?.name) &&
    isText(response?.description) &&
    isOneOf(response?.category, CATEGORY_VALUES) &&
    isOneOf(response?.framework, FRAMEWORK_VALUES) &&
    isOneOf(response?.status, STATUS_VALUES) &&
    isCalendarDate(response?.updatedAt)
  );
}

/** Copies known fields only, so new contract fields never reach the UI. */
export function toComponentRecord(
  response: ComponentResponse,
): ComponentRecord {
  if (!isWellFormed(response)) {
    throw new Error("The backend returned a malformed component.");
  }
  return {
    id: response.id,
    name: response.name,
    description: response.description,
    category: response.category,
    framework: response.framework,
    status: response.status,
    updatedAt: response.updatedAt,
  };
}
