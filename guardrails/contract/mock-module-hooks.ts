import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { REPOSITORY_ROOT } from "../repository.ts";

const SOURCE_ROOT = new URL("src/", pathToFileURL(`${REPOSITORY_ROOT}/`));

/**
 * Lets plain Node load the mock-backed query services unmodified: resolves
 * `@/` and compiles the one `.tsx` module their configs import. Only the
 * parity capture uses this; `yarn test` stays loader-free (CODE-04). Delete it
 * with the last `mock-data.ts`.
 */
export function registerMockModuleHooks(): void {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
      const base = new URL(specifier.slice(2), SOURCE_ROOT).href;
      const target = [`${base}.ts`, `${base}.tsx`].find((candidate) =>
        ts.sys.fileExists(fileURLToPath(candidate)),
      );
      return nextResolve(target ?? specifier, context);
    },
    load(url, context, nextLoad) {
      if (!url.endsWith(".tsx")) return nextLoad(url, context);
      const file = fileURLToPath(url);
      const { outputText } = ts.transpileModule(ts.sys.readFile(file) ?? "", {
        fileName: file,
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ESNext,
        },
      });
      return { format: "module", source: outputText, shortCircuit: true };
    },
  });
}
