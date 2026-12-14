export type Ownership = "shared" | "page";

/** Cobalt outline marks the shared core; grey marks page-owned code. */
export const OWNERSHIP_BORDER_CLASS: Record<Ownership, string> = {
  shared: "border-primary",
  page: "border-input",
};
