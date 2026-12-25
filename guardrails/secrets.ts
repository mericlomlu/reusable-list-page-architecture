import type { RepositoryFile } from "./repository.ts";

export interface SecretPattern {
  readonly name: string;
  readonly target: "path" | "content";
  readonly regex: string;
  readonly flags: string;
}

/** GATE-06: reports the path and pattern name only, never the matched text. */
export function secretViolations(
  files: readonly RepositoryFile[],
  patterns: readonly SecretPattern[],
): string[] {
  const compiled = patterns.map((pattern) => ({
    ...pattern,
    expression: new RegExp(pattern.regex, pattern.flags),
  }));
  return files.flatMap((file) =>
    compiled
      .filter(({ expression, target }) => expression.test(file[target]))
      .map(({ name }) => `${file.path}: ${name}`),
  );
}
