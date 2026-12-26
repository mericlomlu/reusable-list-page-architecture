import type { BackendSchemas } from "@/lib/backend/client";

export type IssueRecord = Readonly<BackendSchemas["IssueRecord"]>;

export type IssueAssignee = Readonly<BackendSchemas["IssueAssignee"]>;

export type IssueStatus = IssueRecord["status"];

export type IssuePriority = IssueRecord["priority"];

export type IssueLabel = IssueRecord["label"];

export type IssueSortKey = "updated" | "created";

export type IssueFilterKey = "status" | "priority" | "label" | "assignee";
