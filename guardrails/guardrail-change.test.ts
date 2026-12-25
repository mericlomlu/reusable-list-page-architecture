import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import {
  checkGuardrailChange,
  describesGuardrailChange,
  protectedChanges,
} from "./guardrail-change.ts";
import { readRepositoryFile } from "./repository.ts";

describe("GATE-04 protected paths", () => {
  test("rejects additions, changes and deletions of protected paths", () => {
    for (const file of [
      ".github/workflows/verify.yml",
      "guardrails/exceptions.json",
      "contract/parity/issues.json",
      "biome.json",
      "tsconfig.json",
      "next.config.ts",
      "playwright.config.ts",
      "package.json",
      "yarn.lock",
      ".nvmrc",
      ".gitattributes",
    ]) {
      for (const status of ["A", "M", "D", "T"]) {
        assert.deepEqual(protectedChanges(`${status}\0${file}\0`), [
          `${status} ${file}`,
        ]);
      }
    }
  });

  test("protects existing tests but welcomes new ones", () => {
    for (const file of ["src/lib/a.test.ts", "e2e/issues.spec.ts"]) {
      assert.equal(protectedChanges(`M\0${file}\0`).length, 1);
      assert.equal(protectedChanges(`D\0${file}\0`).length, 1);
      assert.deepEqual(protectedChanges(`A\0${file}\0`), []);
    }
  });

  test("ignores ordinary paths and lookalikes", () => {
    assert.deepEqual(
      protectedChanges("M\0src/lib/a.ts\0M\0src/package.json\0D\0README.md\0"),
      [],
    );
    assert.deepEqual(protectedChanges(""), []);
  });
});

describe("GATE-04 description", () => {
  test("rejects missing, empty and placeholder sections", () => {
    for (const body of [
      "",
      "## Summary\ntext",
      "## Guardrail change\n",
      "## Guardrail change\r\n\r\n## Notes\r\ntext",
      "## Guardrail change\n<!-- explain -->\n## Notes\ntext",
      "## Guardrail change\n<!-- unclosed text",
      "## Guardrail change\nN/A\n",
      "## Guardrail change\n- None.\n",
      "text ## Guardrail change\ntext",
      "<!--\n## Guardrail change\ntext\n-->",
    ]) {
      assert.equal(describesGuardrailChange(body), false, body);
    }
  });

  test("rejects the untouched pull request template", () => {
    const template = readRepositoryFile(".github/pull_request_template.md");
    assert.match(template, /^## Guardrail change$/m);
    assert.equal(describesGuardrailChange(template), false);
  });

  test("accepts a filled section anywhere in the body", () => {
    for (const body of [
      "## Guardrail change\nAdded a rule.",
      "## Summary\r\nx\r\n## Guardrail change\r\n\r\nAdded a rule.\r\n## Notes",
      "## Guardrail change\n<!-- hint -->\n\n### What\nAdded a rule.\n",
    ]) {
      assert.equal(describesGuardrailChange(body), true, body);
    }
  });
});

test("GATE-04 reads a real diff, renames included", () => {
  const repository = mkdtempSync(path.join(tmpdir(), "guardrail-change-"));
  const git = (...args: string[]): string =>
    execFileSync("git", args, { cwd: repository, encoding: "utf8" }).trim();
  const commit = (): string => {
    git("-c", "core.autocrlf=false", "add", "-A");
    git(
      ...["-c", "user.name=Test", "-c", "user.email=test@example.com"],
      ...[
        "-c",
        "commit.gpgsign=false",
        "-c",
        "core.autocrlf=false",
        "commit",
        "-q",
        "-m",
        "change",
      ],
    );
    return git("rev-parse", "HEAD");
  };
  const at = (name: string): string => path.join(repository, name);
  try {
    git("init", "-q");
    mkdirSync(at("src"));
    writeFileSync(at("src/a.test.ts"), "test\n");
    const base = commit();
    writeFileSync(at("src/a.ts"), "code\n");
    const ordinary = commit();
    renameSync(at("src/a.test.ts"), at("src/a.txt"));
    const renamed = commit();

    const described = "## Guardrail change\nMoved a test.";
    assert.equal(checkGuardrailChange(repository, base, ordinary, ""), 0);
    assert.equal(checkGuardrailChange(repository, base, renamed, ""), 1);
    assert.equal(checkGuardrailChange(repository, base, renamed, described), 0);
  } finally {
    rmSync(repository, { recursive: true, force: true });
  }
});
