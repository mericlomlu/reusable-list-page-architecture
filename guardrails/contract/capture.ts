import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPOSITORY_ROOT } from "../repository.ts";
import {
  captureParity,
  parityPath,
  serializeFixture,
} from "./parity-capture.ts";

// Regenerates contract/parity/ for the mock-backed domains; frozen ones stay: node --conditions=react-server guardrails/contract/capture.ts
for (const { fixture } of await captureParity()) {
  const target = path.join(REPOSITORY_ROOT, parityPath(fixture.domain));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, serializeFixture(fixture));
  process.stdout.write(
    `${fixture.domain}: ${fixture.records.length} records, ${fixture.cases.length} cases\n`,
  );
}
