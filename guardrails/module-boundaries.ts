import ts from "typescript";
import type { RepositoryFile } from "./repository.ts";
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
