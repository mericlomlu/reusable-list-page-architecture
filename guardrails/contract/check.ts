import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  REPOSITORY_ROOT,
  readRepositoryFile,
  readRepositoryJson,
} from "../repository.ts";
import { frozenParityProblems } from "./frozen-parity.ts";
import {
  captureParity,
  FROZEN_PARITY,
  type ParityCapture,
  parityPath,
  serializeFixture,
} from "./parity-capture.ts";
import {
  parityCoverageProblems,
  parityFixtureProblems,
  parseParityFixture,
} from "./parity-fixture.ts";
import { OPENAPI_PATH, renderSchema, SCHEMA_PATH } from "./schema.ts";
import { contractSourceProblems } from "./source.ts";

function parityProblems({ fixture, coverage }: ParityCapture): string[] {
  const file = parityPath(fixture.domain);
  const text = readRepositoryFile(file);
  const committed = parseParityFixture(JSON.parse(text));
  const problems = [
    ...parityFixtureProblems(committed, fixture.domain, coverage.pageSize),
    ...parityCoverageProblems(committed, coverage),
    ...(text === serializeFixture(fixture)
      ? []
      : ["replay against the mock query service differs"]),
  ];
  return problems.map((problem) => `${file}: ${problem}`);
}

const captures = await captureParity();
const expectedFiles = [
  ...FROZEN_PARITY.map(({ domain }) => domain),
  ...captures.map(({ fixture }) => fixture.domain),
].map((domain) => `${domain}.json`);
const actualFiles = readdirSync(path.join(REPOSITORY_ROOT, "contract/parity"));

const problems = [
  ...contractSourceProblems(
    readRepositoryJson("contract/source.json"),
    readFileSync(path.join(REPOSITORY_ROOT, OPENAPI_PATH)),
  ),
  ...((await renderSchema()) === readRepositoryFile(SCHEMA_PATH)
    ? []
    : [`${SCHEMA_PATH} is stale: run yarn contract:generate`]),
  ...actualFiles
    .filter((file) => !expectedFiles.includes(file))
    .map((file) => `contract/parity/${file}: unexpected file`),
  ...FROZEN_PARITY.flatMap((frozen) => {
    const file = parityPath(frozen.domain);
    return frozenParityProblems(frozen, readRepositoryFile(file)).map(
      (problem) => `${file}: ${problem}`,
    );
  }),
  ...captures.flatMap(parityProblems),
];

if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Contract, generated types and ${expectedFiles.length} parity captures match.\n`,
  );
}
