import ts from "typescript";
import type { RepositoryFile } from "./repository.ts";
import { descendants, lineOf, parseScript } from "./source-text.ts";

const MAP_FILE = /^e2e\/feature-maps\/[^/]+\.md$/;
/** The same files as `testMatch` in playwright.config.ts; others never run. */
const SPEC_FILE = /^e2e\/.+\.spec\.ts$/;
const ROW_ID = /^[A-Z]{2,}-\d{2,}$/;
const TITLE_ID = /\b[A-Z]{2,}-\d{2,}\b/g;

interface Located {
  readonly id: string;
  readonly at: string;
}

interface Findings {
  readonly ids: readonly Located[];
  readonly problems: readonly string[];
}

/** Rows of the form `| ID | user action | observable proof |`. */
function readMap({ path, content }: RepositoryFile): Findings {
  const ids: Located[] = [];
  const problems: string[] = [];
  for (const [index, line] of content.split(/\r?\n/).entries()) {
    if (!line.trimStart().startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1);
    const [id = "", ...rest] = cells.map((cell) => cell.trim());
    if (id === "ID" || /^:?-+:?$/.test(id)) continue;
    const at = `${path}:${index + 1}`;
    if (!ROW_ID.test(id)) problems.push(`${at} row without a valid ID`);
    else ids.push({ id, at });
    if (rest.length !== 2 || rest.includes("")) {
      problems.push(`${at} row needs an action and a proof`);
    }
  }
  if (ids.length === 0) problems.push(`${path} maps nothing`);
  return { ids, problems };
}

/** A `test(...)` call; hooks, steps and `describe` are not tests. */
function isTestCall(node: ts.Node): node is ts.CallExpression {
  return (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "test"
  );
}

/** `import { test as t }` would hide its tests from `isTestCall`. */
function isAliasedTest(node: ts.Node): boolean {
  return (
    (ts.isImportSpecifier(node) &&
      node.propertyName?.text === "test" &&
      node.name.text !== "test") ||
    (ts.isVariableDeclaration(node) &&
      node.initializer !== undefined &&
      ts.isIdentifier(node.initializer) &&
      node.initializer.text === "test")
  );
}

function readSpec(file: RepositoryFile): Findings {
  const source = parseScript(file);
  const ids: Located[] = [];
  const problems: string[] = [];
  for (const node of descendants(source)) {
    const at = `${file.path}:${lineOf(source, node.getStart(source))}`;
    if (isAliasedTest(node)) problems.push(`${at} aliased test function`);
    if (!isTestCall(node)) continue;
    const title = node.arguments.at(0);
    const found =
      title && ts.isStringLiteralLike(title)
        ? (title.text.match(TITLE_ID) ?? [])
        : [];
    if (found.length === 1) ids.push({ id: found[0], at });
    else problems.push(`${at} test title must name exactly one ID`);
  }
  if (ids.length === 0) problems.push(`${file.path} tests nothing`);
  return { ids, problems };
}

function repeated(entries: readonly Located[]): string[] {
  return entries
    .filter(({ id }, index) => entries.findIndex((e) => e.id === id) !== index)
    .map(({ id, at }) => `${at} repeats ${id}`);
}

/**
 * TEST-06: Feature Map rows and Playwright tests match one to one, by the ID
 * that a test's literal title names.
 */
export function featureMapViolations(
  files: readonly RepositoryFile[],
): string[] {
  const maps = files.filter(({ path }) => MAP_FILE.test(path)).map(readMap);
  const specs = files.filter(({ path }) => SPEC_FILE.test(path)).map(readSpec);
  const rows = maps.flatMap(({ ids }) => ids);
  const tests = specs.flatMap(({ ids }) => ids);
  const mapped = new Set(rows.map(({ id }) => id));
  const tested = new Set(tests.map(({ id }) => id));
  return [
    ...[...maps, ...specs].flatMap(({ problems }) => problems),
    ...repeated(rows),
    ...repeated(tests),
    ...rows
      .filter(({ id }) => !tested.has(id))
      .map(({ id, at }) => `${at} ${id} has no test`),
    ...tests
      .filter(({ id }) => !mapped.has(id))
      .map(({ id, at }) => `${at} ${id} is not in a Feature Map`),
  ];
}
