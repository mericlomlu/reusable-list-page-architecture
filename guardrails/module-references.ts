import ts from "typescript";
import { innermost, memberAccess, outermost } from "./global-references.ts";
import { descendants } from "./source-text.ts";

const REQUIRE_OWNERS: ReadonlySet<string> = new Set([
  "global",
  "globalThis",
  "module",
  "self",
  "window",
]);

export interface ModuleReference {
  readonly node: ts.Node;
  readonly kind: "static" | "import()" | "require";
  /** The expression that names the module; missing when it is not traceable. */
  readonly specifier: ts.Expression | undefined;
}

/** `require`, or a `require` member of the global or CommonJS objects. */
function requireExpression(node: ts.Node): ts.Expression | undefined {
  if (!ts.isIdentifier(node)) return undefined;
  if (node.text === "require") {
    const { parent } = node;
    const isName = "name" in parent && parent.name === node;
    return isName && !ts.isShorthandPropertyAssignment(parent)
      ? undefined
      : node;
  }
  if (!REQUIRE_OWNERS.has(node.text)) return undefined;
  const member = memberAccess(node);
  return member?.name === "require" ? member.access : undefined;
}

function requireReference(node: ts.Node): ModuleReference | undefined {
  const callee = requireExpression(node);
  if (!callee) return undefined;
  const outer = outermost(callee);
  const call = outer.parent;
  const isCall = ts.isCallExpression(call) && call.expression === outer;
  return {
    node,
    kind: "require",
    specifier: isCall ? call.arguments[0] : undefined,
  };
}

function importReference(node: ts.Node): ModuleReference | undefined {
  if (ts.isImportDeclaration(node)) {
    return { node, kind: "static", specifier: node.moduleSpecifier };
  }
  if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
    return { node, kind: "static", specifier: node.moduleSpecifier };
  }
  if (ts.isExternalModuleReference(node)) {
    return { node, kind: "static", specifier: node.expression };
  }
  if (ts.isImportTypeNode(node)) {
    const { argument } = node;
    const literal = ts.isLiteralTypeNode(argument)
      ? argument.literal
      : undefined;
    return {
      node,
      kind: "static",
      specifier:
        literal && ts.isStringLiteralLike(literal) ? literal : undefined,
    };
  }
  if (
    ts.isCallExpression(node) &&
    node.expression.kind === ts.SyntaxKind.ImportKeyword
  ) {
    return { node, kind: "import()", specifier: node.arguments[0] };
  }
  return undefined;
}

/**
 * Every form that names another module. A local called `require` counts too:
 * nothing under these checks has a reason to reuse that name.
 */
export function moduleReferences(source: ts.SourceFile): ModuleReference[] {
  return descendants(source)
    .map((node) => importReference(node) ?? requireReference(node))
    .filter((reference) => reference !== undefined);
}

/** The module name when it is a plain string or template literal. */
export function literalSpecifier({
  specifier,
}: ModuleReference): string | undefined {
  const value = specifier && innermost(specifier);
  return value && ts.isStringLiteralLike(value) ? value.text : undefined;
}
