import { execFileSync } from "node:child_process";

/** Any change to these counts, additions included. */
const PROTECTED_PATH =
  /^(?:(?:\.github|guardrails|contract)\/|(?:biome\.json|tsconfig\.json|next\.config\.ts|playwright\.config\.ts|package\.json|yarn\.lock|\.nvmrc|\.gitattributes)$)/;
/** New tests are welcome; changing, renaming or deleting one counts. */
const EXISTING_TEST = /^(?:src\/.*\.test\.ts$|e2e\/)/;
const EMPTY_ANSWERS: ReadonlySet<string> = new Set([
  "",
  "na",
  "no",
  "none",
  "notapplicable",
  "tbd",
  "todo",
]);

/**
 * Protected paths in `git diff --no-renames --name-status -z` output. Without
 * rename detection a rename is a deletion plus an addition, so moving a file
 * out of, or into, a protected path is seen on both sides.
 */
export function protectedChanges(nameStatus: string): string[] {
  const fields = nameStatus.split("\0");
  const changes: string[] = [];
  for (let index = 0; index + 1 < fields.length; index += 2) {
    const status = fields[index];
    const file = fields[index + 1];
    const isProtected =
      PROTECTED_PATH.test(file) || (status !== "A" && EXISTING_TEST.test(file));
    if (isProtected) changes.push(`${status} ${file}`);
  }
  return changes;
}

/** True when the description has a filled `## Guardrail change` section. */
export function describesGuardrailChange(body: string): boolean {
  const visible = body
    .replaceAll("\r\n", "\n")
    .replace(/<!--[\s\S]*?(?:-->|$)/g, "");
  const section =
    /^## Guardrail change[ \t]*\n([\s\S]*?)(?=^##? |$(?![\s\S]))/m;
  const answer = (section.exec(visible)?.[1] ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
  return !EMPTY_ANSWERS.has(answer);
}

/** GATE-04: the exit code for the change between two commits. */
export function checkGuardrailChange(
  repository: string,
  base: string,
  head: string,
  body: string,
): number {
  const diff = execFileSync(
    "git",
    ["diff", "--no-renames", "--name-status", "-z", `${base}...${head}`, "--"],
    { cwd: repository, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  const changes = protectedChanges(diff);
  if (changes.length === 0) {
    process.stdout.write("No guardrail was touched.\n");
    return 0;
  }
  process.stdout.write(`Guardrail paths touched:\n${changes.join("\n")}\n`);
  if (describesGuardrailChange(body)) {
    process.stdout.write("Described; accepting it is the owner's decision.\n");
    return 0;
  }
  process.stdout.write(
    'Fill in "## Guardrail change": what changed, why, and which bad case still fails.\n',
  );
  return 1;
}

if (import.meta.main) {
  const [base, head] = process.argv.slice(2);
  if (!base || !head) throw new Error("usage: guardrail-change <base> <head>");
  process.exitCode = checkGuardrailChange(
    process.cwd(),
    base,
    head,
    process.env.PR_BODY ?? "",
  );
}
