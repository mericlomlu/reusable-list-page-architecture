import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { lintFixtures } from "./biome-sandbox.ts";
import { hexColorViolations, viewportViolations } from "./design-tokens.ts";
import { messageParityViolations } from "./messages.ts";
import { reExportViolations } from "./module-boundaries.ts";
import {
  filesBelow,
  gitVisibleFiles,
  type RepositoryFile,
  readRepositoryJson,
} from "./repository.ts";
import { type SecretPattern, secretViolations } from "./secrets.ts";
import {
  type GuardrailException,
  skippedTestViolations,
  suppressionViolations,
} from "./suppressions.ts";

const VISIBLE_FILES = gitVisibleFiles();
const SOURCE_FILES = filesBelow("src");
const EXCEPTIONS = readRepositoryJson(
  "guardrails/exceptions.json",
) as GuardrailException[];
const SECRET_PATTERNS = readRepositoryJson(
  "guardrails/secret-patterns.json",
) as SecretPattern[];

type Check = (files: readonly RepositoryFile[]) => string[];

function file(path: string, content: string): RepositoryFile {
  return { path, content };
}

function assertRejects(
  check: Check,
  path: string,
  contents: readonly string[],
): void {
  for (const content of contents) {
    assert.equal(check([file(path, content)]).length, 1, content);
  }
}

function assertAccepts(
  check: Check,
  path: string,
  contents: readonly string[],
): void {
  for (const content of contents) {
    assert.deepEqual(check([file(path, content)]), [], content);
  }
}

test("the scans see the repository", () => {
  const paths = new Set(VISIBLE_FILES.map(({ path }) => path));
  for (const path of [
    "package.json",
    "messages/tr/nav.json",
    "src/app/[locale]/layout.tsx",
    "guardrails/guardrails.test.ts",
  ]) {
    assert.ok(paths.has(path), path);
  }
  assert.ok(SOURCE_FILES.some(({ path }) => path === "src/app/globals.css"));
});

describe("CODE-06 message parity", () => {
  const en = file("messages/en/nav.json", '{"a":{"b":"x"},"c":"y"}');

  test("the repository complies", () => {
    assert.deepEqual(messageParityViolations(VISIBLE_FILES), []);
  });

  test("rejects missing files and nested keys on either side", () => {
    assert.deepEqual(
      messageParityViolations([
        en,
        file("messages/tr/nav.json", '{"a":{"d":"x"},"c":"y"}'),
      ]),
      [
        'messages/tr lacks nav.json/"a"/"b"',
        'messages/en lacks nav.json/"a"/"d"',
      ],
    );
    assert.ok(messageParityViolations([en]).length > 0);
    assert.ok(
      messageParityViolations([
        en,
        file("messages/tr/nav.json", '{"a":"x","c":"y"}'),
      ]).length > 0,
    );
  });

  test("accepts equal keys with different text and order", () => {
    assert.deepEqual(
      messageParityViolations([
        en,
        file("messages/tr/nav.json", '{"c":"z","a":{"b":"w"}}'),
      ]),
      [],
    );
  });
});

describe("CODE-07 design tokens", () => {
  const component = "src/components/x.tsx";

  test("the repository complies", () => {
    assert.deepEqual(hexColorViolations(SOURCE_FILES), []);
    assert.deepEqual(viewportViolations(SOURCE_FILES), []);
  });

  test("rejects hex color literals", () => {
    assertRejects(hexColorViolations, component, [
      'const a = "#fff";',
      'const a = "#0A0B0C80";',
      'const a = <p className="bg-[#1a2b3c]" />;',
      'const a = "shadow-[0_0_4px_#abcd_inset]";',
      "const a = `1px solid #123456 $" + "{b}`;",
    ]);
    assertRejects(hexColorViolations, "src/app/[locale]/page.tsx", [
      'const a = "#fff";',
    ]);
  });

  test("accepts tokens, comments, lookalikes and the four fixed files", () => {
    assertAccepts(hexColorViolations, component, [
      'const a = "bg-card"; // was #ffffff',
      'const a = "/page#section";',
      'const a = "https://example.com/#person";',
      "const a = <p>Issue #201</p>;",
      'const a = "&#8217;";',
    ]);
    for (const path of [
      "src/app/[locale]/layout.tsx",
      "src/app/[locale]/opengraph-image.tsx",
      "src/app/manifest.ts",
      "src/app/apple-icon.tsx",
      "src/app/globals.css",
      "src/lib/x.ts",
    ]) {
      assertAccepts(hexColorViolations, path, ['const a = "#fff";']);
    }
  });

  test("rejects static viewport units", () => {
    assertRejects(viewportViolations, component, [
      'const a = <p className="h-screen" />;',
      'const a = "flex lg:min-h-screen";',
      'const a = "!max-h-screen";',
      'const a = "h-[calc(100vh-4rem)]";',
    ]);
    assertRejects(viewportViolations, "src/app/globals.css", [
      ".a { height: 100vh; }",
      ".a { @apply h-screen; }",
    ]);
  });

  test("accepts dynamic viewport units and comments", () => {
    assertAccepts(viewportViolations, component, [
      'const a = "h-dvh w-screen"; // not h-screen',
      'const a = "h-[100dvh] max-h-[50vh]";',
    ]);
    assertAccepts(viewportViolations, "src/app/globals.css", [
      "/* not 100vh */ .a { height: 100dvh; }",
    ]);
  });
});

describe("ARCH-03 barrels and re-exports", () => {
  const path = "src/features/issues-example/x.ts";

  test("the repository complies", () => {
    assert.deepEqual(reExportViolations(SOURCE_FILES), []);
  });

  test("rejects every re-export form", () => {
    assertRejects(reExportViolations, path, [
      'export * from "@/features/packages-example/config";',
      'export * as config from "./config";',
      'export { a } from "@/features/packages-example/config";',
      'export { a as b } from "./config";',
      'export type { A } from "./types";',
      'export { type A } from "./types";',
      'import { a } from "./config"; export { a };',
      'import a from "./config"; export default a;',
    ]);
  });

  test("rejects barrel files", () => {
    for (const name of ["index.ts", "index.tsx"]) {
      assertRejects(reExportViolations, `src/features/list-page/${name}`, [
        "export const a = 1;",
      ]);
    }
  });

  test("accepts direct imports and local exports", () => {
    assertAccepts(reExportViolations, path, [
      'import { a } from "@/features/list-page/paginate"; export const b = a(1);',
      "const a = 1; export { a };",
      "const a = 1; export default a;",
      '// export * from "./config"',
      "const a = 'export * from \"./config\"';",
    ]);
  });
});

describe("GATE-05 suppressions", () => {
  const path = "src/lib/x.tsx";
  const rule = "lint/suspicious/noConsole";
  const listed: GuardrailException = {
    standard: "QUAL-01",
    file: path,
    rule,
    reason: "Fixture.",
    removeWhen: "Never.",
    pullRequest: "https://example.com/pull/1",
  };
  const site = `// biome-ignore ${rule}: fixture reason\n`;
  const withEntries =
    (...entries: GuardrailException[]): Check =>
    (files) =>
      suppressionViolations(files, entries);

  test("the repository complies", () => {
    assert.deepEqual(suppressionViolations(VISIBLE_FILES, EXCEPTIONS), []);
    assert.deepEqual(skippedTestViolations(VISIBLE_FILES), []);
  });

  test("rejects unlisted suppressions", () => {
    assertRejects(withEntries(), path, [
      site,
      `const a = <p>{/* biome-ignore ${rule}: reason */}</p>;`,
      `const a = <p\n  // biome-ignore ${rule}: reason\n  id="a" />;`,
      "// @ts-expect-error fixture reason\nconst a = 1;",
    ]);
    assertRejects(withEntries(), "src/app/x.css", [
      `/* biome-ignore ${rule}: reason */`,
    ]);
    assertRejects(withEntries(listed), path, [site + site]);
  });

  test("rejects stale and malformed entries", () => {
    assertRejects(withEntries(listed), path, ["const a = 1;"]);
    assertRejects(withEntries(listed, listed), path, [site]);
    assertRejects(withEntries({ ...listed, reason: " " }), path, [site]);
  });

  test("rejects suppressions without a reason or a single rule", () => {
    assertRejects(withEntries(listed), path, [
      `// biome-ignore ${rule}`,
      `// biome-ignore ${rule}:`,
      `// biome-ignore ${rule}: <explanation>`,
    ]);
    for (const broad of ["lint", "lint/suspicious", "format"]) {
      assertRejects(withEntries({ ...listed, rule: broad }), path, [
        `// biome-ignore ${broad}: reason`,
      ]);
    }
    assertRejects(withEntries({ ...listed, rule: "@ts-expect-error" }), path, [
      "// @ts-expect-error\nconst a = 1;",
    ]);
  });

  test("rejects file-wide and unchecked directives", () => {
    assertRejects(withEntries(), path, [
      "// @ts-ignore\nconst a = 1;",
      "/* @ts-ignore */ const a = 1;",
      "// @ts-nocheck\nconst a = 1;",
      `// biome-ignore-all ${rule}: reason`,
      `// biome-ignore-start ${rule}: reason`,
    ]);
  });

  test("accepts listed suppressions and directive-like text", () => {
    assertAccepts(withEntries(listed), path, [site]);
    assertAccepts(withEntries(), path, [
      'const a = "// @ts-ignore";',
      "const a = <p>// biome-ignore lint: prose</p>;",
    ]);
  });

  test("rejects skipped and focused tests", () => {
    assertRejects(skippedTestViolations, "src/lib/x.test.ts", [
      'test.skip("a", () => {});',
      'describe.only("a", () => {});',
      'test["skip"]("a", () => {});',
      'test("a", (t) => t.skip());',
      'test("a", { skip: true }, () => {});',
      'it("a", { "only": true }, () => {});',
      'import { skip as later } from "node:test";',
    ]);
  });

  test("accepts running tests", () => {
    assertAccepts(skippedTestViolations, "src/lib/x.test.ts", [
      'test("does not .skip", { timeout: 5 }, () => {});',
      'import { test } from "node:test";',
    ]);
  });
});

describe("GATE-06 secrets", () => {
  const scan: Check = (files) => secretViolations(files, SECRET_PATTERNS);
  // Assembled at run time so that no fixture is a literal secret in Git.
  const filler = "a1B2".repeat(12);
  const secrets: Record<string, string> = {
    "pem-private-key": ["-----BEGIN", "RSA PRIVATE", "KEY-----"].join(" "),
    "database-url-userinfo-password": `postgresql:/${"/"}app:${filler}@db/x`,
    "database-url-query-password": `jdbc:postgresql:/${"/"}db/x?user=a&password${"="}${filler}`,
    "github-token": `gh${"p_"}${filler}`,
    "github-fine-grained-token": `github_${"pat_"}${filler}`,
    "aws-access-key-id": `AK${"IA"}${"A1".repeat(8)}`,
    "bearer-token": `Authorization: Bear${"er "}${filler}`,
    "api-key-assignment": `API_${"KEY="}${filler}`,
  };

  test("the repository complies", () => {
    assert.deepEqual(scan(VISIBLE_FILES), []);
  });

  test("rejects each content pattern without printing its value", () => {
    for (const [name, secret] of Object.entries(secrets)) {
      assert.deepEqual(scan([file("a.txt", `x\n${secret}\n`)]), [
        `a.txt: ${name}`,
      ]);
    }
    assert.deepEqual(
      SECRET_PATTERNS.map(({ name }) => name).sort(),
      ["env-file", ...Object.keys(secrets)].sort(),
    );
  });

  test("rejects environment files", () => {
    for (const path of [".env", ".env.local", "a/.env.production"]) {
      assert.deepEqual(scan([file(path, "")]), [`${path}: env-file`]);
    }
  });

  test("accepts placeholders and example files", () => {
    for (const path of [".env.example", "src/lib/server/env.ts"]) {
      assertAccepts(scan, path, [
        "postgresql://app:change-me@localhost/x",
        `postgresql://app:$${"{DB_PASSWORD}"}@localhost/x`,
        "jdbc:postgresql://localhost/x?user=a&password=change-me",
        "jdbc:postgresql://localhost/x",
        "Authorization: Bearer <token>",
        "API_KEY=",
      ]);
    }
  });
});

describe("Biome rules reject and accept", () => {
  const issues = "src/features/issues-example";
  const listPage = "src/features/list-page";
  const boundary = "lint/style/noRestrictedImports";

  // [folder or file, import specifier, allowed]
  const imports: [string, string, boolean][] = [
    ...["components", "issues", "deployments", "packages"].flatMap(
      (domain, index, all): [string, string, boolean][] => {
        const other = all[(index + 1) % all.length];
        const service = `src/features/${domain}-example/query-service.ts`;
        return [
          ...all
            .filter((name) => name !== domain)
            .map((name): [string, string, boolean] => [
              `src/features/${domain}-example`,
              `@/features/${name}-example/config`,
              false,
            ]),
          [service, `../${other}-example/config.ts`, false],
          [service, "@/features/overview/hero", false],
          [service, "@/lib/server/backend-client", true],
          [service, "../../lib/server/backend-client.ts", true],
          [`src/features/${domain}-example`, "./config.ts", true],
          [
            `src/features/${domain}-example`,
            "@/lib/server/backend-client",
            false,
          ],
        ];
      },
    ),
    [issues, "../packages-example/config.ts", false],
    [issues, "@/features/overview/hero", false],
    [issues, "@/features/templates-reference/layer-previews", false],
    [issues, "../architecture-reference/ownership.ts", false],
    [issues, "@/features/reference-ui/section-heading", false],
    [issues, "../../lib/server/backend-client.ts", false],
    [issues, "@/features/issues-example/config", true],
    [issues, "@/features/list-page/paginate", true],
    [issues, "../list-page/paginate.ts", true],
    [issues, "@/components/ui/button", true],
    [listPage, "@/features/issues-example/config", false],
    [listPage, "../issues-example/config.ts", false],
    [listPage, "@/features/a-new-feature/x", false],
    [listPage, "../a-new-feature/x.ts", false],
    [listPage, "../../features/a-new-feature/x.ts", false],
    [listPage, "../../lib/server/backend-client.ts", false],
    [listPage, "@/features/list-page/types", true],
    [listPage, "./types.ts", true],
    [listPage, "../../lib/utils.ts", true],
    [listPage, "@/lib/utils", true],
    ["src/components/ui", "../../features/list-page/types.ts", false],
    ["src/components/ui", "@/app/manifest", false],
    ["src/lib", "@/features/list-page/types", false],
    ["src/lib", "../features/list-page/types.ts", false],
    ["src/lib", "../app/manifest.ts", false],
    ["src/lib/server", "../../features/list-page/types.ts", false],
    ["src/lib/server", "./backend-client.ts", false],
    ["src/config", "@/features/list-page/types", false],
    ["src/i18n", "@/app/manifest", false],
    ["src/lib", "@/i18n/routing", true],
    ["src/lib/server", "./env.ts", true],
    ["src/app/api/issues", "@/lib/server/backend-client", false],
    ["src/app/api/issues", "@/features/issues-example/query-service", true],
    ["src/features/overview", "@/lib/server/backend-client", false],
    ["src/features/overview", "@/features/list-page/types", true],
  ];

  const statements: [string, (specifier: string) => string][] = [
    ["value", (from) => `import { a } from "${from}";\na();`],
    ["type", (from) => `import type { A } from "${from}";\nexport let a: A;`],
    ["dynamic", (from) => `export const a = await import("${from}");`],
    ["star", (from) => `export * from "${from}";`],
    ["named", (from) => `export { a } from "${from}";`],
  ];

  test("import boundaries", () => {
    const cases = imports.flatMap(([target, specifier, allowed], index) => {
      const isFile = target.endsWith(".ts");
      return statements
        .filter(([kind]) => !isFile || kind === "value")
        .map(([kind, statement]) => ({
          name: `${target} ${kind} ${specifier}`,
          allowed,
          fixture: file(
            isFile ? target : `${target}/${kind}-${index}.ts`,
            statement(specifier),
          ),
        }));
    });
    const found = lintFixtures(cases.map(({ fixture }) => fixture));
    for (const { name, allowed, fixture } of cases) {
      const rejected = found.get(fixture)?.includes(boundary);
      assert.equal(rejected, !allowed, name);
    }
  });

  test("code rules", () => {
    const nested = (depth: number): string =>
      `export function f(a: number) {\n${"if (a) {\n".repeat(depth)}a += 1;\n${"}\n".repeat(depth)}return a;\n}`;
    const environment = "export const a = process.env.A;";
    // [rule, path, content, allowed]
    const cases: [string, string, string, boolean][] = [
      ["style/noProcessEnv", "src/lib/a.ts", environment, false],
      ["style/noProcessEnv", "src/lib/server/log.ts", environment, false],
      ["style/noProcessEnv", "src/app/page.tsx", environment, false],
      [
        "style/noProcessEnv",
        "guardrails/contract/check.ts",
        environment,
        false,
      ],
      ["style/noProcessEnv", "src/lib/site-url.ts", environment, true],
      ["style/noProcessEnv", "src/lib/server/env.ts", environment, true],
      ["suspicious/noExplicitAny", "src/lib/b.ts", "export let a: any;", false],
      [
        "suspicious/noExplicitAny",
        "src/lib/c.ts",
        "export let a: unknown;",
        true,
      ],
      [
        "style/noNonNullAssertion",
        "src/lib/d.ts",
        "export const f = (a?: string) => a!.length;",
        false,
      ],
      [
        "style/noNonNullAssertion",
        "src/lib/e.ts",
        "export const f = (a?: string) => a?.length;",
        true,
      ],
      [
        "suspicious/noTsIgnore",
        "src/lib/f.ts",
        "// @ts-ignore\nexport const a = 1;",
        false,
      ],
      ["suspicious/noConsole", "src/lib/g.ts", "console.error(1);", false],
      [
        "suspicious/noFocusedTests",
        "src/lib/h.test.ts",
        'test.only("a", () => {});',
        false,
      ],
      [
        "suspicious/noSkippedTests",
        "src/lib/i.test.ts",
        'test.skip("a", () => {});',
        false,
      ],
      [
        "suspicious/noImportCycles",
        "src/lib/cycle-a.ts",
        'import { b } from "./cycle-b.ts";\nexport const a = () => b;',
        false,
      ],
      [
        "suspicious/noImportCycles",
        "src/lib/cycle-b.ts",
        'import { a } from "./cycle-a.ts";\nexport const b = () => a;',
        false,
      ],
      [
        "suspicious/noImportCycles",
        "src/lib/no-cycle.ts",
        'import { a } from "./cycle-a.ts";\nexport const c = a;',
        true,
      ],
      [
        "style/useFilenamingConvention",
        "src/lib/camelCase.ts",
        "export const a = 1;",
        false,
      ],
      [
        "style/useFilenamingConvention",
        "src/app/[locale]/kebab-case.ts",
        "export const a = 1;",
        true,
      ],
      [
        "style/useFilenamingConvention",
        "src/app/[...rest].ts",
        "export const a = 1;",
        true,
      ],
      // Nesting depth n scores 1 + 2 + ... + n, so 5 is exactly the ceiling.
      [
        "complexity/noExcessiveCognitiveComplexity",
        "src/lib/j.ts",
        nested(6),
        false,
      ],
      [
        "complexity/noExcessiveCognitiveComplexity",
        "src/lib/k.ts",
        nested(5),
        true,
      ],
      [
        "nursery/noFloatingPromises",
        "src/lib/l.ts",
        "async function f() {}\nf();",
        false,
      ],
      [
        "nursery/noFloatingPromises",
        "src/lib/m.ts",
        "async function f() {}\nawait f();",
        true,
      ],
    ];
    const fixtures = cases.map(([, path, content]) => file(path, content));
    const found = lintFixtures(fixtures);
    for (const [index, [rule, path, , allowed]] of cases.entries()) {
      const rejected = found.get(fixtures[index])?.includes(`lint/${rule}`);
      assert.equal(rejected, !allowed, `${rule} ${path}`);
    }
  });
});
