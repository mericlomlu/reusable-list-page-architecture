import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  REPOSITORY_ROOT,
  type RepositoryFile,
  toPosixPath,
} from "./repository.ts";

const BIOME = createRequire(import.meta.url).resolve(
  "@biomejs/biome/bin/biome",
);

/**
 * The gitlab reporter: in 2.4.2 "json" leaves Windows paths unescaped and
 * "rdjson" omits the path of file-level diagnostics.
 */
type BiomeReport = readonly {
  readonly check_name: string;
  readonly location: { readonly path: string };
}[];

/** Appended to every fixture to prove that Biome really linted the file. */
const CANARY_SOURCE = "\ndebugger;\n";
const CANARY_RULE = "lint/suspicious/noDebugger";

/** Splits fixtures so that no round holds the same path twice. */
function toRounds(fixtures: readonly RepositoryFile[]): RepositoryFile[][] {
  const rounds: Map<string, RepositoryFile>[] = [];
  for (const fixture of fixtures) {
    let round = rounds.find((candidate) => !candidate.has(fixture.path));
    if (!round) {
      round = new Map();
      rounds.push(round);
    }
    round.set(fixture.path, fixture);
  }
  return rounds.map((round) => [...round.values()]);
}

function lintRound(
  fixtures: readonly RepositoryFile[],
): Map<string, readonly string[]> {
  const sandbox = mkdtempSync(path.join(tmpdir(), "biome-guardrails-"));
  try {
    for (const name of ["biome.json", ".gitignore"]) {
      copyFileSync(path.join(REPOSITORY_ROOT, name), path.join(sandbox, name));
    }
    for (const fixture of fixtures) {
      const target = path.join(sandbox, fixture.path);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, `${fixture.content}${CANARY_SOURCE}`);
    }
    const { stdout } = spawnSync(
      process.execPath,
      [BIOME, "lint", "--reporter=gitlab", "--max-diagnostics=none"],
      { cwd: sandbox, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    const report: BiomeReport = JSON.parse(stdout);
    return new Map(
      fixtures.map((fixture) => {
        const rules = report
          .filter(({ location }) => toPosixPath(location.path) === fixture.path)
          .map((diagnostic) => diagnostic.check_name);
        if (!rules.includes(CANARY_RULE)) {
          throw new Error(`Biome did not lint ${fixture.path}`);
        }
        return [fixture.path, rules.filter((rule) => rule !== CANARY_RULE)];
      }),
    );
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

/**
 * Lints fixtures at their representative paths with the real biome.json and
 * returns each fixture's diagnostics. Files on disk are used because Biome
 * 2.4.2 reports no lint diagnostics for `--stdin-file-path`: it exits 1 for
 * valid and invalid input alike, which proves nothing.
 */
export function lintFixtures(
  fixtures: readonly RepositoryFile[],
): Map<RepositoryFile, readonly string[]> {
  return new Map(
    toRounds(fixtures).flatMap((round) => {
      const rules = lintRound(round);
      return round.map((fixture): [RepositoryFile, readonly string[]] => [
        fixture,
        rules.get(fixture.path) ?? [],
      ]);
    }),
  );
}
