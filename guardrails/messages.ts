import type { RepositoryFile } from "./repository.ts";

function keyPaths(value: unknown, prefix: string): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  const entries = Object.entries(value);
  if (entries.length === 0) return [`${prefix}{}`];
  return entries.flatMap(([key, child]) =>
    keyPaths(child, `${prefix}/${JSON.stringify(key)}`),
  );
}

/** `file` plus key path for each message below `messages/{locale}/`. */
function messageKeys(
  files: readonly RepositoryFile[],
  locale: string,
): Set<string> {
  const root = `messages/${locale}/`;
  return new Set(
    files
      .filter((file) => file.path.startsWith(root))
      .flatMap((file) => {
        const name = file.path.slice(root.length);
        return [name, ...keyPaths(JSON.parse(file.content), name)];
      }),
  );
}

/** CODE-06: `en` and `tr` hold the same files with the same keys. */
export function messageParityViolations(
  files: readonly RepositoryFile[],
): string[] {
  const en = messageKeys(files, "en");
  const tr = messageKeys(files, "tr");
  return [
    ...[...en.difference(tr)].map((key) => `messages/tr lacks ${key}`),
    ...[...tr.difference(en)].map((key) => `messages/en lacks ${key}`),
  ];
}
