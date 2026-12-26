import type { BackendSchemas } from "@/lib/backend/client";

export type ComponentRecord = Readonly<BackendSchemas["ComponentRecord"]>;

export type ComponentCategory = ComponentRecord["category"];

export type ComponentFramework = ComponentRecord["framework"];

export type ComponentStatus = ComponentRecord["status"];

export type ComponentSortKey = "updated" | "name" | "status";

export type ComponentFilterKey = "category" | "framework" | "status";
