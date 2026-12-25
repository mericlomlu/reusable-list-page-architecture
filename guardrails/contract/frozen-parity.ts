import { createHash } from "node:crypto";
import {
  type ParityCoverage,
  parityCoverageProblems,
  parityFixtureProblems,
  parseParityFixture,
} from "./parity-fixture.ts";

/** A capture whose mock is gone: it can be checked, but not made again. */
export interface FrozenParity {
  readonly domain: string;
  /** Replaces the replay: without a mock, only the bytes prove no edit. */
  readonly sha256: string;
  readonly coverage: ParityCoverage;
}

/** Everything `contract:check` can still prove about a frozen capture. */
export function frozenParityProblems(
  { domain, sha256, coverage }: FrozenParity,
  text: string,
): string[] {
  const committed = parseParityFixture(JSON.parse(text));
  const actual = createHash("sha256").update(text).digest("hex");
  return [
    ...parityFixtureProblems(committed, domain, coverage.pageSize),
    ...parityCoverageProblems(committed, coverage),
    ...(actual === sha256
      ? []
      : ["differs from the capture frozen when its mock was removed"]),
  ];
}
