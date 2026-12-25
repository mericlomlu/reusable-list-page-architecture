import ts from "typescript";
import type { RepositoryFile } from "./repository.ts";
import {
  descendants,
  isScript,
  isStylesheet,
  lineOf,
  parseScript,
  scriptComments,
  stylesheetComments,
  type TextAtLine,
} from "./source-text.ts";

const EXCEPTION_FIELDS = [
  "standard",
  "file",
  "rule",
  "reason",
  "removeWhen",
  "pullRequest",
] as const;

export type GuardrailException = Readonly<
  Record<(typeof EXCEPTION_FIELDS)[number], string>
>;

const FORBIDDEN_DIRECTIVE =
  /@ts-(?:ignore|nocheck)\b|\bbiome-ignore-(?:all|start|end)\b/;
const BIOME_IGNORE = /\bbiome-ignore\s+([^\s:]+)\s*(?::\s*([\s\S]*))?/;
const BIOME_IGNORE_WORD = /\bbiome-ignore\b(?!-)/;
const EXPECT_ERROR = /@ts-expect-error\b[\s:–—-]*([\s\S]*)/;
const SINGLE_LINT_RULE = /^lint\/[a-z0-9]+\/[A-Za-z0-9]+$/;
const COMMENT_END = /\s*\*\/\s*$/;

const TEST_FUNCTIONS: ReadonlySet<string> = new Set([
  "describe",
  "it",
  "suite",
  "test",
]);
const FORBIDDEN_TEST_MODES: ReadonlySet<string> = new Set([
  "fixme",
  "only",
  "skip",
]);

function commentsOf(file: RepositoryFile): TextAtLine[] {
  if (isStylesheet(file)) return stylesheetComments(file.content);
  return isScript(file) ? scriptComments(parseScript(file)) : [];
}

function hasReason(reason: string | undefined): boolean {
  const text = reason?.replace(COMMENT_END, "").trim() ?? "";
  return /\w/.test(text) && !/^<.*>$/.test(text);
}

interface Suppression {
  readonly file: string;
  readonly line: number;
  readonly rule: string;
  readonly reasoned: boolean;
}

function toSuppression(
  file: string,
  { text, line }: TextAtLine,
): Suppression | undefined {
  if (BIOME_IGNORE_WORD.test(text)) {
    const [, rule = "(no rule)", reason] = BIOME_IGNORE.exec(text) ?? [];
    return { file, line, rule, reasoned: hasReason(reason) };
  }
  const expected = EXPECT_ERROR.exec(text);
  if (!expected) return undefined;
  return {
    file,
    line,
    rule: "@ts-expect-error",
    reasoned: hasReason(expected[1]),
  };
}

function exceptionShapeViolations(exceptions: readonly unknown[]): string[] {
  return exceptions.flatMap((entry, index) => {
    const fields = Object.entries(entry ?? {});
    const valid =
      fields.length === EXCEPTION_FIELDS.length &&
      EXCEPTION_FIELDS.every((name) =>
        fields.some(
          ([key, value]) =>
            key === name && typeof value === "string" && value.trim() !== "",
        ),
      );
    return valid
      ? []
      : [`exceptions.json[${index}] needs exactly: ${EXCEPTION_FIELDS}`];
  });
}

function siteViolations({ file, line, rule, reasoned }: Suppression): string[] {
  const at = `${file}:${line}`;
  const narrow = rule === "@ts-expect-error" || SINGLE_LINT_RULE.test(rule);
  return [
    ...(narrow ? [] : [`${at} suppression must name one lint rule`]),
    ...(reasoned ? [] : [`${at} suppression has no reason`]),
  ];
}

/**
 * GATE-05: suppressions and exceptions.json match one to one, so an unlisted
 * suppression and a stale entry both fail.
 */
export function suppressionViolations(
  files: readonly RepositoryFile[],
  exceptions: readonly GuardrailException[],
): string[] {
  const comments = files.flatMap((file) =>
    commentsOf(file).map((comment) => ({ file: file.path, comment })),
  );
  const forbidden = comments
    .filter(({ comment }) => FORBIDDEN_DIRECTIVE.test(comment.text))
    .map(({ file, comment }) => `${file}:${comment.line} forbidden directive`);
  const suppressions = comments
    .map(({ file, comment }) => toSuppression(file, comment))
    .filter((suppression) => suppression !== undefined);

  const unmatched = [...exceptions];
  const unlisted = suppressions.filter(({ file, rule }) => {
    const index = unmatched.findIndex(
      (entry) => entry.file === file && entry.rule === rule,
    );
    if (index === -1) return true;
    unmatched.splice(index, 1);
    return false;
  });

  return [
    ...exceptionShapeViolations(exceptions),
    ...forbidden,
    ...suppressions.flatMap(siteViolations),
    ...unlisted.map(
      ({ file, line, rule }) =>
        `${file}:${line} ${rule} is not in exceptions.json`,
    ),
    ...unmatched.map(
      ({ file, rule }) => `${file} ${rule} is a stale exceptions.json entry`,
    ),
  ];
}

function isTestModeAccess(node: ts.Node): boolean {
  if (ts.isPropertyAccessExpression(node)) {
    return FORBIDDEN_TEST_MODES.has(node.name.text);
  }
  return (
    ts.isElementAccessExpression(node) &&
    ts.isStringLiteralLike(node.argumentExpression) &&
    FORBIDDEN_TEST_MODES.has(node.argumentExpression.text)
  );
}

function isTestModeOption(node: ts.Node): boolean {
  if (!ts.isCallExpression(node)) return false;
  const callee = node.expression;
  const name = ts.isPropertyAccessExpression(callee) ? callee.name : callee;
  if (!ts.isIdentifier(name) || !TEST_FUNCTIONS.has(name.text)) return false;
  return node.arguments
    .filter(ts.isObjectLiteralExpression)
    .flatMap((options) => [...options.properties])
    .some(
      ({ name: key }) =>
        key !== undefined &&
        (ts.isIdentifier(key) || ts.isStringLiteralLike(key)) &&
        FORBIDDEN_TEST_MODES.has(key.text),
    );
}

function isTestModeImport(node: ts.Node): boolean {
  if (!ts.isImportSpecifier(node)) return false;
  const specifier = node.parent.parent.parent.moduleSpecifier;
  return (
    ts.isStringLiteral(specifier) &&
    specifier.text === "node:test" &&
    FORBIDDEN_TEST_MODES.has((node.propertyName ?? node.name).text)
  );
}

/**
 * Playwright's `fail()` turns a failing test into a passing one. It is reached
 * through `test`, `test.info()` or a `testInfo` argument of any name, so only
 * `assert.fail()`, which does fail the test, is left out.
 */
function isExpectedFailure(node: ts.Node): boolean {
  if (!ts.isIdentifier(node) && !ts.isStringLiteralLike(node)) return false;
  if (node.text !== "fail") return false;
  const access = node.parent;
  const isMember =
    (ts.isPropertyAccessExpression(access) && access.name === node) ||
    (ts.isElementAccessExpression(access) &&
      access.argumentExpression === node);
  return isMember && access.expression.getText() !== "assert";
}

/**
 * GATE-05: `.skip` and `.only`, plus their `node:test` and Playwright
 * equivalents.
 */
export function skippedTestViolations(
  files: readonly RepositoryFile[],
): string[] {
  return files.filter(isScript).flatMap((file) => {
    const source = parseScript(file);
    return descendants(source)
      .filter(
        (node) =>
          isTestModeAccess(node) ||
          isExpectedFailure(node) ||
          isTestModeOption(node) ||
          isTestModeImport(node),
      )
      .map(
        (node) =>
          `${file.path}:${lineOf(source, node.getStart(source))} skipped or focused test`,
      );
  });
}
