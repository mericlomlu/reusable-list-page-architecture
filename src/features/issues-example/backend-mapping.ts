import type { components } from "../../lib/api-contract/schema.d.ts";
import { isCalendarDate, isOneOf, isText } from "../../lib/json-fields.ts";
import { LABEL_VALUES, PRIORITY_VALUES, STATUS_VALUES } from "./config.ts";
import type { IssueRecord } from "./types.ts";

type IssueResponse = components["schemas"]["IssueResponse"];

/** `null` means unassigned; a missing assignee breaks the contract (API-02). */
function isAssignee(value: IssueResponse["assignee"] | undefined): boolean {
  return (
    value === null ||
    (isText(value?.id) && isText(value?.name) && isText(value?.initials))
  );
}

/** The generated type is a promise, not a check: this reads real JSON. */
function isWellFormed(response: IssueResponse | null): boolean {
  return (
    isText(response?.id) &&
    Number.isSafeInteger(response?.number) &&
    Number(response?.number) >= 1 &&
    isText(response?.title) &&
    isOneOf(response?.status, STATUS_VALUES) &&
    isOneOf(response?.priority, PRIORITY_VALUES) &&
    isOneOf(response?.label, LABEL_VALUES) &&
    isAssignee(response?.assignee) &&
    isCalendarDate(response?.createdAt) &&
    isCalendarDate(response?.updatedAt)
  );
}

/** Copies known fields only, so new contract fields never reach the UI. */
export function toIssueRecord(response: IssueResponse): IssueRecord {
  if (!isWellFormed(response)) {
    throw new Error("The backend returned a malformed issue.");
  }
  const { assignee } = response;
  return {
    id: response.id,
    number: response.number,
    title: response.title,
    status: response.status,
    priority: response.priority,
    label: response.label,
    assignee: assignee && {
      id: assignee.id,
      name: assignee.name,
      initials: assignee.initials,
    },
    createdAt: response.createdAt,
    updatedAt: response.updatedAt,
  };
}
