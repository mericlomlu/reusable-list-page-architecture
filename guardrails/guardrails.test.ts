import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { lintFixtures } from "./biome-sandbox.ts";
import { hexColorViolations, viewportViolations } from "./design-tokens.ts";
import { environmentViolations } from "./environment.ts";
import { featureMapViolations } from "./feature-maps.ts";
import { messageParityViolations } from "./messages.ts";
import {
  moduleBoundaryViolations,
  reExportViolations,
} from "./module-boundaries.ts";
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

describe("ARCH-03 and ARCH-04 module references", () => {
  const issues = "src/features/issues-example/x.ts";
  const service = "src/features/issues-example/query-service.ts";
  // A placeholder for the fixtures' own templates, not for these.
  const hole = "$" + "{name}";
  const forms: ((specifier: string) => string)[] = [
    (from) => `import { a } from ${from};`,
    (from) => `import type { A } from ${from};`,
    (from) => `import ${from};`,
    (from) => `export { a } from ${from};`,
    (from) => `export * from ${from};`,
    (from) => `import a = require(${from});`,
    (from) => `type A = typeof import(${from});`,
    (from) => `type A = import(${from}).A;`,
    (from) => `const a = import(${from});`,
    (from) => `const a = import((${from} as string));`,
    (from) => `const a = require(${from});`,
    (from) => `const a = (require as Load)?.(${from});`,
    (from) => `const a = globalThis.require(${from});`,
    (from) => `const a = globalThis["require"](${from});`,
    (from) => `const a = module.require(${from});`,
  ];
  const inEveryForm = (specifier: string): string[] =>
    forms.map((form) => form(JSON.stringify(specifier)));

  test("the repository complies", () => {
    assert.deepEqual(moduleBoundaryViolations(SOURCE_FILES), []);
  });

  test("rejects a forbidden target in every form and spelling", () => {
    for (const specifier of [
      "@/features/packages-example/config",
      "../packages-example/config",
      "..\\packages-example\\config",
      "@\\features\\packages-example\\config",
      "@/features/list-page/../packages-example/config",
      "./../../features/packages-example",
      "@/lib/server/backend-client",
      "../../lib/server/backend-client.ts",
      "@/lib/../lib/server/backend-client/http",
    ]) {
      assertRejects(moduleBoundaryViolations, issues, inEveryForm(specifier));
    }
    assertRejects(moduleBoundaryViolations, issues, [
      "const a = import(`../packages-example/config`);",
      "const a = require(`../packages-example/config`);",
    ]);
  });

  // [importer, specifier, allowed]
  const targets: [string, string, boolean][] = [
    ...["components", "issues", "deployments", "packages"].flatMap(
      (domain, index, all): [string, string, boolean][] => {
        const folder = `src/features/${domain}-example`;
        const other = all[(index + 1) % all.length];
        return [
          [`${folder}/query-service.ts`, "@/lib/server/backend-client", true],
          [
            `${folder}/query-service.ts`,
            "../../lib/server/backend-client.ts",
            true,
          ],
          [`${folder}/query-service.ts`, `../${other}-example/config`, false],
          [
            `${folder}/a/query-service.ts`,
            "@/lib/server/backend-client",
            false,
          ],
          [`${folder}/x.ts`, "@/lib/server/backend-client", false],
          [`${folder}/x.ts`, `../${other}-example/config`, false],
          [`${folder}/x.ts`, "@/features/overview/hero", false],
          [`${folder}/x.ts`, "../templates-reference/layer-previews", false],
          [`${folder}/x.ts`, "@/features/reference-ui/code-figure", false],
          [`${folder}/x.ts`, "@/features/list-page/paginate", true],
          [`${folder}/x.ts`, `../${domain}-example/config`, true],
        ];
      },
    ),
    ...["components/ui", "lib", "config", "i18n"].flatMap(
      (layer): [string, string, boolean][] => [
        [`src/${layer}/x.ts`, "@/app/manifest", false],
        [`src/${layer}/x.ts`, "@/features/list-page/types", false],
        [`src/${layer}/x.ts`, "@/i18n/routing", true],
      ],
    ),
    ["src/features/list-page/x.ts", "../a-new-feature/x", false],
    ["src/features/list-page/x.ts", "../overview/hero", false],
    ["src/features/list-page/x.ts", "..", false],
    ["src/features/list-page/x.ts", "./types", true],
    ["src/features/list-page/a/x.ts", "../types", true],
    ["src/features/list-page/x.ts", "@/lib/utils", true],
    ["src/features/overview/x.ts", "../issues-example/config", true],
    ["src/features/overview/x.ts", "@/lib/server/backend-client", false],
    ["src/app/api/issues/route.ts", "@/lib/server/backend-client", false],
    ["src/app/x.tsx", "@/features/issues-example/query-service", true],
    ["src/lib/x.ts", "@/lib/server/backend-clients", true],
    ["src/lib/x.ts", "some-package/features/overview", true],
    ["src/lib/x.ts", "next/server", true],
    ["src/features/overview/x.ts", "../components-example/mock-data", false],
    ["src/app/x.tsx", "@/features/components-example/mock-data.ts", false],
    ["src/app/x.tsx", "@/features/components-example/a/mock-data", false],
    ["src/features/components-example/x.ts", "./mock-data", false],
    ["src/features/components-example/x.ts", "./mock-data-v2.ts", false],
    ["src/features/components-example/query-service.ts", "./mock-data", false],
    ["src/features/components-example/x.ts", "@/config/mock-data", false],
    ["src/app/api/components/route.ts", "./mock-data.ts", false],
    [
      "src/app/api/components/route.ts",
      "@/features/issues-example/mock-data",
      false,
    ],
    [
      "src/app/[locale]/examples/components/page.tsx",
      "@/features/issues-example/mock-data",
      false,
    ],
    ["src/features/overview/x.ts", "../issues-example/mock-data", false],
    ["src/app/x.tsx", "@/features/issues-example/mock-data.ts", false],
    ["src/app/x.tsx", "@/features/issues-example/a/mock-data", false],
    ["src/features/issues-example/x.ts", "./mock-data", false],
    ["src/features/issues-example/x.ts", "./mock-data-v2.ts", false],
    ["src/features/issues-example/query-service.ts", "./mock-data", false],
    ["src/features/issues-example/x.ts", "@/config/mock-data", false],
    ["src/app/api/issues/route.ts", "./mock-data.ts", false],
    [
      "src/app/api/issues/route.ts",
      "@/features/packages-example/mock-data",
      false,
    ],
    [
      "src/app/[locale]/examples/issues/page.tsx",
      "@/features/packages-example/mock-data",
      false,
    ],
    ["src/features/deployments-example/query-service.ts", "./mock-data", true],
    ["src/features/packages-example/query-service.ts", "./mock-data", true],
    ["src/features/components-example/x.ts", "./backend-mapping", true],
    ["src/features/issues-example/x.ts", "./backend-mapping", true],
    ["src/lib/server/backend-client.test.ts", "./backend-client.ts", true],
    ["src/lib/server/log.test.ts", "./backend-client.ts", false],
    ["src/lib/server/a/backend-client.test.ts", "../backend-client.ts", false],
    ["src/lib/server/backend-client.test.ts", "@/app/manifest", false],
  ];

  test("applies each layer's rule to the resolved target", () => {
    for (const [importer, specifier, allowed] of targets) {
      const found = moduleBoundaryViolations([
        file(importer, `require(${JSON.stringify(specifier)});`),
      ]);
      assert.equal(found.length, allowed ? 0 : 1, `${importer} ${specifier}`);
    }
    assertAccepts(
      moduleBoundaryViolations,
      service,
      inEveryForm("@/lib/server/backend-client").filter(
        (content) => !content.includes("module.require"),
      ),
    );
  });

  test("rejects loaders and targets that cannot be traced", () => {
    assertRejects(moduleBoundaryViolations, issues, [
      "require(name);",
      'require("@/features/" + name);',
      `require(\`../../messages/${hole}\`);`,
      "const load = require;",
      'require.resolve("./config");',
      'require.call(null, "./config");',
      '(0, require)("./config");',
      "const a = { require };",
      "globalThis.require(name);",
      'import { createRequire } from "node:module"; createRequire(import.meta.url)("./config");',
      'import * as loader from "module"; loader["createRequire"](import.meta.url);',
      'const { createRequire } = await import("node:module");',
      "createRequire(import.meta.url);",
      "module.createRequire(import.meta.url);",
      "import(name);",
      `import(\`@/features/${hole}/config\`);`,
      `import(\`../${hole}/config\`);`,
      `import(\`../../../${hole}/config\`);`,
      `import(\`../../../messages/${hole}/../../src/features/overview/hero\`);`,
    ]);
  });

  test("accepts message templates, lookalikes and shadowed names", () => {
    assertAccepts(moduleBoundaryViolations, "src/i18n/request.ts", [
      `import(\`../../messages/${hole}/nav.json\`);`,
    ]);
    assertAccepts(moduleBoundaryViolations, issues, [
      '// require("@/features/packages-example/config")',
      "const a = 'import(\"@/features/packages-example/config\")';",
      'item.require("@/features/packages-example/config");',
      "const required = { require: true };",
      "const f = (module: Step) => module.id;",
      "const a = item.module;",
    ]);
  });
});

describe("QUAL-05 environment access", () => {
  const path = "src/lib/x.tsx";
  const access = "export const a = process.env.A;";

  test("the repository complies", () => {
    assert.deepEqual(
      environmentViolations([
        ...SOURCE_FILES,
        ...filesBelow("guardrails"),
        ...filesBelow("e2e"),
        ...VISIBLE_FILES.filter(({ path }) => !path.includes("/")),
      ]),
      [],
    );
    assert.ok(VISIBLE_FILES.some(({ path }) => path === "next.config.ts"));
  });

  test("rejects every module form of process", () => {
    for (const name of ["process", "node:process"]) {
      assertRejects(environmentViolations, path, [
        `import process from "${name}"; process.env.A;`,
        `import { env } from "${name}"; env.A;`,
        `import { cwd } from "${name}";`,
        `import * as p from "${name}"; p.env.A;`,
        `import type { env } from "${name}";`,
        `import p = require("${name}");`,
        `export { env } from "${name}";`,
        `export * from "${name}";`,
        `type A = typeof import("${name}");`,
        `import("${name}");`,
        `import(\`${name}\`);`,
        `require("${name}").env;`,
        `require(\`${name}\`).env;`,
        `globalThis.require("${name}").env;`,
      ]);
    }
  });

  test("rejects direct, aliased, destructured and computed access", () => {
    assertRejects(environmentViolations, path, [
      access,
      "process.env?.A;",
      "process?.env.A;",
      "(process).env.A;",
      "(process as any).env.A;",
      "process!.env.A;",
      'process["env"].A;',
      "process[`env`].A;",
      'process[("env")].A;',
      'process["e" + "nv"].A;',
      "process[key];",
      "\\u0070rocess.env.A;",
      "const proc = process; proc.env.A;",
      "let proc; proc = process;",
      "const { env } = process;",
      "const { env: e } = process;",
      'const { ["env"]: e } = process;',
      "const f = ({ env } = process) => env;",
      "const a = { process };",
      "const a = { ...process };",
      "export { process };",
      "export default process;",
      "(0, process).env.A;",
      "read(process);",
      'Reflect.get(process, "env");',
      "import p = process;",
      'process.getBuiltinModule("node:process").env;',
      "const a = <p>{process.env.A}</p>;",
      "const a = `$" + "{process.env.A}`;",
    ]);
  });

  test("rejects process reached through a global object", () => {
    assertRejects(environmentViolations, path, [
      "globalThis.process.env.A;",
      "globalThis?.process?.env.A;",
      'globalThis["process"].env.A;',
      "globalThis[`process`].env.A;",
      "(globalThis as any).process.env.A;",
      "globalThis[key];",
      "globalThis.globalThis.process.env.A;",
      "const g = globalThis; g.process.env.A;",
      "const { process: p } = globalThis;",
      'Reflect.get(globalThis, "process");',
      "global.process.env.A;",
      "self.process.env.A;",
      "window.process.env.A;",
    ]);
  });

  test("a declaration without run-time output hides nothing", () => {
    assertRejects(environmentViolations, path, [
      "declare const process: any; process.env.A;",
      "declare global { var process: any; } process.env.A;",
      'import type process from "./x"; process.env.A;',
      "interface process {} process.env.A;",
      "function f(process: Step) {} process.env.A;",
    ]);
  });

  test("rejects indirect access in guardrail tests and next.config.ts", () => {
    for (const guarded of [
      "guardrails/guardrails.test.ts",
      "guardrails/contract/contract.test.ts",
      "next.config.ts",
      "next.config.mjs",
    ]) {
      assertRejects(environmentViolations, guarded, [
        access,
        "const { env } = process;",
        "const proc = process; proc.env.A;",
        'import { env } from "node:process";',
        "globalThis.process.env.A;",
      ]);
    }
    assertAccepts(environmentViolations, "next.config.ts", [
      "export default { reactCompiler: true };",
    ]);
  });

  test("accepts a listener on process only when nothing escapes", () => {
    assertAccepts(environmentViolations, "e2e/run.ts", [
      'process.on("SIGINT", () => { process.exitCode = 1; });',
      "run(process.pid);",
    ]);
    assertRejects(environmentViolations, "e2e/run.ts", [
      'process.on("SIGINT", () => {}).env.A;',
      'const proc = process.on("SIGINT", () => {});',
      'process.on("SIGINT", function () { this.env.A; });',
      'process.on("SIGINT", listener);',
      "process.on();",
      "const { on } = process;",
      "listen(process.on);",
    ]);
  });

  test("covers every other script under src/, guardrails/ and e2e/", () => {
    for (const other of [
      "src/proxy.ts",
      "src/lib/x.test.ts",
      "src/lib/x.mjs",
      "src/lib/server/log.ts",
      "src/features/overview/site-url.ts",
      "guardrails/contract/check.ts",
      "e2e/run.ts",
      "e2e/http.ts",
      "e2e/components.spec.ts",
      "e2e/a/environment.ts",
      "src/e2e/environment.ts",
    ]) {
      assertRejects(environmentViolations, other, [access]);
    }
  });

  test("accepts the environment readers", () => {
    for (const reader of [
      "src/lib/site-url.ts",
      "src/lib/server/env.ts",
      "guardrails/guardrail-change.ts",
      "e2e/environment.ts",
    ]) {
      assertAccepts(environmentViolations, reader, [access]);
    }
  });

  test("accepts lookalikes, shadowing locals and harmless members", () => {
    assertAccepts(environmentViolations, path, [
      "// process.env.A",
      'const a = "process.env.A";',
      "const a = <p>process.env.A</p>;",
      "item.process.env;",
      "item?.process;",
      "const processOrder = 1;",
      "const a = { process: 1 };",
      "interface A { process: string }",
      "const { process: step } = item;",
      "const f = (process: Step) => process.env;",
      "const { process } = item; const a = { process };",
      "function process() {} process();",
      "const self = item; self.process();",
      "globalThis.crypto.randomUUID();",
      "(globalThis as typeof globalThis & { a: number }).a;",
      "window.matchMedia(query); listen(window);",
      'import { spawn } from "node:child_process";',
      "process.cwd();",
    ]);
    assertAccepts(environmentViolations, "guardrails/x.ts", [
      'process.stdout.write("a"); process.stderr.write("b");',
      "process.exitCode = 1; run(process.cwd(), process.argv, process.execPath);",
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

  test("rejects skipped, focused and expected-to-fail Playwright tests", () => {
    assertRejects(skippedTestViolations, "e2e/components.spec.ts", [
      'test.skip("COMP-01 a", async () => {});',
      'test.only("COMP-01 a", async () => {});',
      'test.fixme("COMP-01 a", async () => {});',
      'test.fail("COMP-01 a", async () => {});',
      'test.describe.only("a", () => {});',
      'test("COMP-01 a", async () => { test.skip(); });',
      'test["fail"]("COMP-01 a", async () => {});',
      'test["fail"]();',
      "test[`fail`]();",
      "test?.fail();",
      'test("COMP-01 a", async ({}, testInfo) => { testInfo.fail(); });',
      'test("COMP-01 a", async ({}, testInfo) => { testInfo["fail"](); });',
      'test("COMP-01 a", async ({}, info) => { info.fail(); });',
      'test("COMP-01 a", async () => { test.info().fail(); });',
      'test("COMP-01 a", async () => { test.info()["fail"](); });',
    ]);
    assertAccepts(skippedTestViolations, "e2e/components.spec.ts", [
      'test("COMP-01 a", async ({ page }) => { await page.goto("/"); });',
      'assert.fail("unreachable");',
      'const a = { fail: "fail" }; fail(a);',
    ]);
  });

  test("accepts running tests", () => {
    assertAccepts(skippedTestViolations, "src/lib/x.test.ts", [
      'test("does not .skip", { timeout: 5 }, () => {});',
      'import { test } from "node:test";',
    ]);
  });
});

describe("TEST-06 Feature Maps", () => {
  const mapPath = "e2e/feature-maps/a.md";
  const specPath = "e2e/a.spec.ts";
  const map = (...rows: string[]): RepositoryFile =>
    file(
      mapPath,
      ["# A", "| ID | Action | Proof |", "|---|---|---|", ...rows].join("\n"),
    );
  const spec = (...lines: string[]): RepositoryFile =>
    file(specPath, lines.join("\n"));
  const row = (id: string): string => `| ${id} | Does it | Sees it |`;
  const testOf = (title: string): string => `test("${title}", () => {});`;

  test("the repository complies and is mapped", () => {
    assert.deepEqual(featureMapViolations(VISIBLE_FILES), []);
    const paths = VISIBLE_FILES.map(({ path }) => path);
    for (const domain of ["components", "issues"]) {
      assert.ok(paths.includes(`e2e/feature-maps/${domain}.md`), domain);
      assert.ok(paths.includes(`e2e/${domain}.spec.ts`), domain);
    }
  });

  test("accepts rows and tests that match in both directions", () => {
    assert.deepEqual(
      featureMapViolations([
        map(row("AB-01"), row("AB-02")),
        spec(
          'test.describe("group", () => {',
          testOf("AB-01 one"),
          "});",
          "test.beforeEach(() => {});",
          testOf("AB-02 two"),
        ),
        file("src/x.test.ts", testOf("no ID needed")),
      ]),
      [],
    );
  });

  test("rejects a row without a test and a test without a row", () => {
    assert.deepEqual(
      featureMapViolations([
        map(row("AB-01"), row("AB-02")),
        spec(testOf("AB-01 one"), testOf("AB-03 three")),
      ]),
      [
        `${mapPath}:5 AB-02 has no test`,
        `${specPath}:2 AB-03 is not in a Feature Map`,
      ],
    );
  });

  test("rejects an ID that two tests name, in one spec or in two", () => {
    const rows = map(row("AB-01"));
    assert.deepEqual(
      featureMapViolations([
        rows,
        spec(testOf("AB-01 one"), testOf("AB-01 one again")),
      ]),
      [`${specPath}:2 repeats AB-01`],
    );
    assert.deepEqual(
      featureMapViolations([
        rows,
        spec(testOf("AB-01 one")),
        file("e2e/b.spec.ts", testOf("AB-01 one again")),
      ]),
      ["e2e/b.spec.ts:1 repeats AB-01"],
    );
  });

  test("counts only the files that Playwright runs", () => {
    for (const path of [
      "e2e/a.test.ts",
      "e2e/a.spec.tsx",
      "e2e/a.spec.js",
      "e2e/a.spec.mts",
      "src/a.spec.ts",
    ]) {
      assert.deepEqual(
        featureMapViolations([
          map(row("AB-01")),
          file(path, testOf("AB-01 one")),
        ]),
        [`${mapPath}:4 AB-01 has no test`],
        path,
      );
    }
    assert.deepEqual(
      featureMapViolations([
        map(row("AB-01")),
        file("e2e/nested/a.spec.ts", testOf("AB-01 one")),
      ]),
      [],
    );
  });

  test("rejects untraceable tests and malformed maps", () => {
    const rows = [row("AB-01")];
    const tests = [testOf("AB-01 one")];
    for (const extra of [
      testOf("no ID"),
      testOf("AB-01 and AB-02"),
      "test(title, () => {});",
      "test(`AB-01 $" + "{locale}`, () => {});",
      'import { test as t } from "@playwright/test";',
      "const t = test;",
    ]) {
      const files = [map(...rows), spec(...tests, extra)];
      assert.equal(featureMapViolations(files).length, 1, extra);
    }
    for (const extra of [
      row("AB-01"),
      row("one"),
      "| AB-01 | Does it | |",
      "| AB-01 | Does it |",
    ]) {
      const files = [map(...rows, extra), spec(...tests)];
      assert.ok(featureMapViolations(files).length > 0, extra);
    }
    assert.ok(featureMapViolations([map(), spec(...tests)]).length > 0);
    assert.ok(featureMapViolations([map(...rows), spec()]).length > 0);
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
    ["src/lib/server/backend-client.test.ts", "./backend-client.ts", true],
    [
      "src/lib/server/backend-client.test.ts",
      "@/features/list-page/types",
      false,
    ],
    ["src/lib/server/log.test.ts", "./backend-client.ts", false],
    ["src/app/api/issues", "@/lib/server/backend-client", false],
    ["src/app/api/issues", "@/features/issues-example/query-service", true],
    ["src/features/overview", "@/lib/server/backend-client", false],
    ["src/features/overview", "@/features/list-page/types", true],
    ["src/features/components-example", "./mock-data", false],
    ["src/features/components-example", "./mock-data.ts", false],
    ["src/features/components-example", "./mock-data-v2.ts", false],
    ["src/features/components-example", "@/config/mock-data", false],
    ["src/features/components-example/query-service.ts", "./mock-data", false],
    ["src/features/components-example/query-service.ts", "./config.ts", true],
    ["src/app/api/components", "./mock-data", false],
    ["src/app/api/components", "@/features/issues-example/mock-data", false],
    ["src/app/api/components", "@/lib/server/backend-client", false],
    [
      "src/app/api/components",
      "@/features/components-example/query-service",
      true,
    ],
    [
      "src/app/[locale]/examples/components",
      "@/features/issues-example/mock-data",
      false,
    ],
    ["src/features/overview", "@/features/components-example/mock-data", false],
    ["src/app/api/other", "@/features/components-example/mock-data.ts", false],
    [issues, "./mock-data", false],
    [issues, "./mock-data.ts", false],
    [issues, "./mock-data-v2.ts", false],
    [issues, "@/config/mock-data", false],
    [`${issues}/query-service.ts`, "./mock-data", false],
    [`${issues}/query-service.ts`, "./config.ts", true],
    ["src/app/api/issues", "./mock-data", false],
    ["src/app/api/issues", "@/features/packages-example/mock-data", false],
    [
      "src/app/[locale]/examples/issues",
      "@/features/packages-example/mock-data",
      false,
    ],
    ["src/features/overview", "@/features/issues-example/mock-data", false],
    ["src/app/api/other", "@/features/issues-example/mock-data.ts", false],
    ["src/features/deployments-example/query-service.ts", "./mock-data", true],
    ["src/features/packages-example/query-service.ts", "./mock-data", true],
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
      ["style/noProcessEnv", "next.config.ts", environment, false],
      [
        "style/noProcessEnv",
        "guardrails/guardrails.test.ts",
        environment,
        false,
      ],
      ["style/noProcessEnv", "playwright.config.ts", environment, false],
      ["style/noProcessEnv", "e2e/components.spec.ts", environment, false],
      ["style/noProcessEnv", "src/e2e/environment.ts", environment, false],
      ["style/noProcessEnv", "e2e/environment.ts", environment, true],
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
