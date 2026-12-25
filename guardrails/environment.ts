import ts from "typescript";
import { globalReferences, memberAccess } from "./global-references.ts";
import { literalSpecifier, moduleReferences } from "./module-references.ts";
import type { RepositoryFile } from "./repository.ts";
import { isScript, lineOf, parseScript } from "./source-text.ts";

const SCANNED_PATH = /^(?:(?:src|guardrails)\/|next\.config\.[cm]?[jt]s$)/;
const ENVIRONMENT_READER =
  /^(?:src\/lib\/site-url\.ts|src\/lib\/server\/env\.ts|guardrails\/guardrail-change\.ts)$/;
const PROCESS_MODULE = /^(?:node:)?process$/;

/** The only `process` members in use that do not lead to the environment. */
const HARMLESS_MEMBERS: ReadonlySet<string> = new Set([
  "argv",
  "cwd",
  "execPath",
  "exitCode",
  "stderr",
  "stdout",
]);
const PROCESS: ReadonlySet<string> = new Set(["process"]);
const SERVER_GLOBALS: ReadonlySet<string> = new Set(["global", "globalThis"]);
const GLOBAL_OBJECTS: ReadonlySet<string> = new Set([
  ...SERVER_GLOBALS,
  "self",
  "window",
]);

function isHarmlessProcessUse(node: ts.Identifier): boolean {
  const name = memberAccess(node)?.name;
  return name !== undefined && HARMLESS_MEMBERS.has(name);
}

/**
 * True when `process` is read from a global object, or could be because the
 * object is passed on or read with a computed key. The browser names hold no
 * server environment, so only a direct `process` read counts for them.
 */
function reachesProcess(object: ts.Expression, objectName: string): boolean {
  if (ts.isTypeQueryNode(object.parent)) return false;
  const member = memberAccess(object);
  if (member?.name === undefined) return SERVER_GLOBALS.has(objectName);
  return (
    member.name === "process" ||
    (GLOBAL_OBJECTS.has(member.name) &&
      reachesProcess(member.access, member.name))
  );
}

/** QUAL-05: only the environment readers may reach `process.env`. */
export function environmentViolations(
  files: readonly RepositoryFile[],
): string[] {
  return files
    .filter(
      (file) =>
        SCANNED_PATH.test(file.path) &&
        !ENVIRONMENT_READER.test(file.path) &&
        isScript(file),
    )
    .flatMap((file) => {
      const source = parseScript(file);
      const nodes: ts.Node[] = [
        ...moduleReferences(source)
          .filter((reference) =>
            PROCESS_MODULE.test(literalSpecifier(reference) ?? ""),
          )
          .map(({ node }) => node),
        ...globalReferences(source, PROCESS).filter(
          (node) => !isHarmlessProcessUse(node),
        ),
        ...globalReferences(source, GLOBAL_OBJECTS).filter((node) =>
          reachesProcess(node, node.text),
        ),
      ];
      return nodes.map(
        (node) =>
          `${file.path}:${lineOf(source, node.getStart(source))} environment access`,
      );
    });
}
