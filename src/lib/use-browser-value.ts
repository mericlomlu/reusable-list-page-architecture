import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * A value only the browser knows, such as the address. Server HTML and
 * hydration use `serverValue`, so the two always match. `read` must return a
 * primitive: React compares results by identity.
 */
export function useBrowserValue<
  T extends string | number | boolean | null,
  S extends string | number | boolean | null,
>(read: () => T, serverValue: S): T | S {
  return useSyncExternalStore<T | S>(subscribe, read, () => serverValue);
}
