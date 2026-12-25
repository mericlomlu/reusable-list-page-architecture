import path from "node:path";
import ts from "typescript";
import { globalReferences, innermost } from "./global-references.ts";
import {
  literalSpecifier,
  type ModuleReference,
  moduleReferences,
} from "./module-references.ts";
import { type RepositoryFile, toPosixPath } from "./repository.ts";
import { isScript, lineOf, parseScript } from "./source-text.ts";

const BARREL_FILE = /(?:^|\/)index\.[cm]?[jt]sx?$/;

function importedNames(source: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const clause = statement.importClause;
    if (clause?.name) names.add(clause.name.text);
    const bindings = clause?.namedBindings;
    if (!bindings) continue;
    if (ts.isNamespaceImport(bindings)) names.add(bindings.name.text);
    else for (const element of bindings.elements) names.add(element.name.text);
  }
  return names;
}

function isReExport(
  statement: ts.Statement,
  imported: ReadonlySet<string>,
): boolean {
  if (ts.isExportAssignment(statement)) {
    return (
      ts.isIdentifier(statement.expression) &&
      imported.has(statement.expression.text)
    );
  }
  if (!ts.isExportDeclaration(statement)) return false;
  if (statement.moduleSpecifier) return true;
  const clause = statement.exportClause;
  return (
    clause !== undefined &&
    ts.isNamedExports(clause) &&
    clause.elements.some((element) =>
      imported.has((element.propertyName ?? element.name).text),
    )
  );
}

/** ARCH-03: no barrel files and no re-exports, direct or via an import. */
export function reExportViolations(files: readonly RepositoryFile[]): string[] {
  return files
    .filter((file) => file.path.startsWith("src/") && isScript(file))
    .flatMap((file) => {
      const source = parseScript(file);
      const imported = importedNames(source);
      const reExports = source.statements
        .filter((statement) => isReExport(statement, imported))
        .map(
          (statement) =>
            `${file.path}:${lineOf(source, statement.getStart(source))} re-export`,
        );
      return BARREL_FILE.test(file.path)
        ? [`${file.path} barrel file`, ...reExports]
        : reExports;
    });
}

const LEAF_LAYER = /^src\/(?:components|lib|config|i18n)\//;
const APP_OR_FEATURE = /^src\/(?:app|features)(?:\/|$)/;
const DOMAIN = /^(?:components|issues|deployments|packages)-example$/;
const NOT_FOR_DOMAINS = /^(?:.+-example|overview|.+-reference|reference-ui)$/;
const BACKEND_CLIENT = /^src\/lib\/server\/backend-client(?:[./?#]|$)/;
/** The query services, and the one unit test of the client itself. */
const BACKEND_CALLER =
  /^src\/(?:features\/(?:components|issues|deployments|packages)-example\/query-service|lib\/server\/backend-client\.test)\.ts$/;
/** These domains read the backend; mock records must not return (API-07). */
const CONNECTED_MOCK =
  /^src\/features\/(?:components|issues)-example\/(?:.+\/)?mock-data[^/]*(?:\/|$)/i;
const MOCK_DATA = /(?:^|\/)mock-data[^/]*(?:\/|$)/i;
const CONNECTED_CODE =
  /^src\/(?:features\/(?:components|issues)-example|app\/api\/(?:components|issues)|app\/\[locale\]\/examples\/(?:components|issues))\//;
const LOADER_MODULE = /^(?:node:)?module$/;
const LOADER_GLOBALS: ReadonlySet<string> = new Set([
  "createRequire",
  "module",
]);

/** The repository path a specifier names; package names stay as they are. */
function resolveSpecifier(importer: string, specifier: string): string {
  const posix = toPosixPath(specifier);
  if (posix.startsWith("@/")) {
    return path.posix.normalize(`src/${posix.slice(2)}`);
  }
  return /^\.\.?(?:\/|$)/.test(posix)
    ? path.posix.normalize(path.posix.join(path.posix.dirname(importer), posix))
    : posix;
}

/** The folder name for `src/features/<name>/...`, "" for `src/features`. */
function featureOf(file: string): string | undefined {
  const [root, layer, name = ""] = file.split("/");
  return root === "src" && layer === "features" ? name : undefined;
}

function targetViolation(importer: string, target: string): string | undefined {
  if (BACKEND_CLIENT.test(target) && !BACKEND_CALLER.test(importer)) {
    return "ARCH-04 backend client outside a query service";
  }
  if (
    CONNECTED_MOCK.test(target) ||
    (CONNECTED_CODE.test(importer) && MOCK_DATA.test(target))
  ) {
    return "API-07 mock data for a backend-connected domain";
  }
  if (LEAF_LAYER.test(importer) && APP_OR_FEATURE.test(target)) {
    return "ARCH-03 shared layer reaches app or features";
  }
  const from = featureOf(importer);
  const to = featureOf(target);
  if (from === undefined || to === undefined || from === to) return undefined;
  if (from === "list-page") return "ARCH-03 list-page reaches another feature";
  return DOMAIN.test(from) && NOT_FOR_DOMAINS.test(to)
    ? "ARCH-03 domain reaches another feature"
    : undefined;
}

/**
 * True for `import()` of a template whose fixed start is a folder beside
 * `src/`, such as the message files: no value of the variable part names a
 * source module without a `..` of its own.
 */
function staysOutsideSource(
  importer: string,
  { kind, specifier }: ModuleReference,
): boolean {
  const value = specifier && innermost(specifier);
  if (kind !== "import()" || !value || !ts.isTemplateExpression(value)) {
    return false;
  }
  const head = toPosixPath(value.head.text);
  const folder = resolveSpecifier(
    importer,
    head.slice(0, head.lastIndexOf("/") + 1),
  );
  return (
    head.startsWith("../") &&
    /^(?!src\/)\w[^/]*\//.test(folder) &&
    value.templateSpans.every(({ literal }) => !literal.text.includes(".."))
  );
}

function referenceViolation(
  importer: string,
  reference: ModuleReference,
): string | undefined {
  const specifier = literalSpecifier(reference);
  if (specifier === undefined) {
    return staysOutsideSource(importer, reference)
      ? undefined
      : `ARCH-03 untraceable ${reference.kind}`;
  }
  return LOADER_MODULE.test(specifier)
    ? "ARCH-03 module loader"
    : targetViolation(importer, resolveSpecifier(importer, specifier));
}

/** ARCH-03 and ARCH-04 for every form that can name a module. */
export function moduleBoundaryViolations(
  files: readonly RepositoryFile[],
): string[] {
  return files
    .filter((file) => file.path.startsWith("src/") && isScript(file))
    .flatMap((file) => {
      const source = parseScript(file);
      const at = (node: ts.Node): string =>
        `${file.path}:${lineOf(source, node.getStart(source))}`;
      const references = moduleReferences(source);
      const counted = new Set(references.map(({ node }) => node));
      return [
        ...references.flatMap((reference) => {
          const violation = referenceViolation(file.path, reference);
          return violation ? [`${at(reference.node)} ${violation}`] : [];
        }),
        ...globalReferences(source, LOADER_GLOBALS)
          .filter((node) => !counted.has(node))
          .map((node) => `${at(node)} ARCH-03 module loader`),
      ];
    });
}
