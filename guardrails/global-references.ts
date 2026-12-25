import ts from "typescript";
import { descendants } from "./source-text.ts";

/** The access or call around `node`, past parentheses and type assertions. */
export function outermost(node: ts.Expression): ts.Expression {
  let current = node;
  while (
    ts.isParenthesizedExpression(current.parent) ||
    ts.isAsExpression(current.parent) ||
    ts.isTypeAssertionExpression(current.parent) ||
    ts.isSatisfiesExpression(current.parent) ||
    ts.isNonNullExpression(current.parent)
  ) {
    current = current.parent;
  }
  return current;
}

/** The expression inside parentheses and type assertions. */
export function innermost(node: ts.Expression): ts.Expression {
  let current = node;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isTypeAssertionExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isNonNullExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

export interface MemberAccess {
  readonly access: ts.Expression;
  /** Undefined when the key is computed. */
  readonly name: string | undefined;
}

/** The `object.name` or `object["name"]` that reads directly from `object`. */
export function memberAccess(object: ts.Expression): MemberAccess | undefined {
  const outer = outermost(object);
  const access = outer.parent;
  if (ts.isPropertyAccessExpression(access) && access.expression === outer) {
    return { access, name: access.name.text };
  }
  if (ts.isElementAccessExpression(access) && access.expression === outer) {
    const key = innermost(access.argumentExpression);
    return { access, name: ts.isStringLiteralLike(key) ? key.text : undefined };
  }
  return undefined;
}

/** True when the identifier only names a member, declaration, label or type. */
function isNameOnly(node: ts.Identifier): boolean {
  const { parent } = node;
  if (ts.isShorthandPropertyAssignment(parent)) return false;
  if (ts.isExportSpecifier(parent)) {
    return (
      parent.parent.parent.moduleSpecifier !== undefined ||
      (parent.propertyName ?? parent.name) !== node
    );
  }
  return (
    ("name" in parent && parent.name === node) ||
    ("propertyName" in parent && parent.propertyName === node) ||
    ("label" in parent && parent.label === node) ||
    (ts.isQualifiedName(parent) && parent.right === node) ||
    ts.isTypeReferenceNode(parent) ||
    ts.isImportTypeNode(parent)
  );
}

function checkerFor(source: ts.SourceFile): ts.TypeChecker {
  const host: ts.CompilerHost = {
    fileExists: (name) => name === source.fileName,
    getCanonicalFileName: (name) => name,
    getCurrentDirectory: () => "",
    getDefaultLibFileName: () => "",
    getNewLine: () => "\n",
    getSourceFile: (name) => (name === source.fileName ? source : undefined),
    readFile: () => undefined,
    useCaseSensitiveFileNames: () => true,
    writeFile: () => undefined,
  };
  const options: ts.CompilerOptions = {
    allowJs: true,
    noLib: true,
    noResolve: true,
    target: ts.ScriptTarget.Latest,
    types: [],
  };
  return ts.createProgram([source.fileName], options, host).getTypeChecker();
}

function symbolOf(
  checker: ts.TypeChecker,
  node: ts.Identifier,
): ts.Symbol | undefined {
  if (ts.isShorthandPropertyAssignment(node.parent)) {
    return checker.getShorthandAssignmentValueSymbol(node.parent);
  }
  return ts.isExportSpecifier(node.parent)
    ? checker.getExportSpecifierLocalTargetSymbol(node.parent)
    : checker.getSymbolAtLocation(node);
}

/** `declare` and `import type` emit nothing, so the global stays visible. */
function existsAtRunTime(declaration: ts.Declaration): boolean {
  if (ts.isTypeOnlyImportDeclaration(declaration)) return false;
  let node: ts.Node = declaration;
  while (!ts.isSourceFile(node)) {
    const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : [];
    if (modifiers?.some(({ kind }) => kind === ts.SyntaxKind.DeclareKeyword)) {
      return false;
    }
    node = node.parent;
  }
  return true;
}

/** Uses of the named globals; locals that shadow them are left out. */
export function globalReferences(
  source: ts.SourceFile,
  names: ReadonlySet<string>,
): ts.Identifier[] {
  const candidates = descendants(source)
    .filter(ts.isIdentifier)
    .filter((node) => names.has(node.text) && !isNameOnly(node));
  if (candidates.length === 0) return [];
  const checker = checkerFor(source);
  return candidates.filter(
    (node) => !symbolOf(checker, node)?.declarations?.some(existsAtRunTime),
  );
}
