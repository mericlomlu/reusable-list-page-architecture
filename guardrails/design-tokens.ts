import type { RepositoryFile } from "./repository.ts";
import {
  isScript,
  isStylesheet,
  literalTexts,
  parseScript,
  stylesheetLines,
} from "./source-text.ts";

/** These files cannot read CSS variables. A fifth entry changes CODE-07. */
export const HEX_LITERAL_FILES: ReadonlySet<string> = new Set([
  "src/app/[locale]/layout.tsx",
  "src/app/[locale]/opengraph-image.tsx",
  "src/app/manifest.ts",
  "src/app/apple-icon.tsx",
]);

const UI_ROOT = /^src\/(?:components|features|app)\//;
const HEX_COLOR =
  /(?<!&)(?:#|%23)(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z-])/i;
const STATIC_VIEWPORT =
  /(?<![\w-])(?:min-|max-)?h-screen(?![\w-])|(?<![\d.])100vh\b/i;

/** CODE-07: colors come from tokens. */
export function hexColorViolations(files: readonly RepositoryFile[]): string[] {
  return files
    .filter((file) => UI_ROOT.test(file.path) && isScript(file))
    .filter((file) => !HEX_LITERAL_FILES.has(file.path))
    .flatMap((file) =>
      literalTexts(parseScript(file))
        .filter(({ text }) => HEX_COLOR.test(text))
        .map(({ line }) => `${file.path}:${line} hex color literal`),
    );
}

/** CODE-07: viewport-sized UI uses `dvh`. */
export function viewportViolations(files: readonly RepositoryFile[]): string[] {
  return files
    .filter((file) => UI_ROOT.test(file.path))
    .filter((file) => isScript(file) || isStylesheet(file))
    .flatMap((file) => {
      const texts = isStylesheet(file)
        ? stylesheetLines(file.content)
        : literalTexts(parseScript(file));
      return texts
        .filter(({ text }) => STATIC_VIEWPORT.test(text))
        .map(({ line }) => `${file.path}:${line} static viewport unit`);
    });
}
