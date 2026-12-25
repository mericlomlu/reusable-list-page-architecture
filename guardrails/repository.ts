import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "..");

/** A file with its repository-relative path, always with forward slashes. */
export interface RepositoryFile {
  readonly path: string;
  readonly content: string;
}

export function toPosixPath(value: string): string {
  return value.replaceAll("\\", "/");
}

export function readRepositoryFile(relativePath: string): string {
  return readFileSync(path.join(REPOSITORY_ROOT, relativePath), "utf8");
}

export function readRepositoryJson(relativePath: string): unknown {
  return JSON.parse(readRepositoryFile(relativePath));
}

/** Every file below `folder`, ignored and untracked files included. */
export function filesBelow(folder: string): RepositoryFile[] {
  return readdirSync(path.join(REPOSITORY_ROOT, folder), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      toPosixPath(
        path.relative(REPOSITORY_ROOT, path.join(entry.parentPath, entry.name)),
      ),
    )
    .sort()
    .map((file) => ({ path: file, content: readRepositoryFile(file) }));
}

/** Every file Git tracks or would add, skipping files deleted on disk. */
export function gitVisibleFiles(): RepositoryFile[] {
  const listed = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: REPOSITORY_ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return [...new Set(listed.split("\0"))]
    .filter((file) => file.length > 0)
    .filter((file) =>
      statSync(path.join(REPOSITORY_ROOT, file), {
        throwIfNoEntry: false,
      })?.isFile(),
    )
    .map((file) => ({
      path: toPosixPath(file),
      content: readRepositoryFile(file),
    }));
}
