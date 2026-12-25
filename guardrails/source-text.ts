import ts from "typescript";
import type { RepositoryFile } from "./repository.ts";

const SCRIPT_FILE = /\.[cm]?[jt]sx?$/;

export function isScript(file: RepositoryFile): boolean {
  return SCRIPT_FILE.test(file.path);
}

export function isStylesheet(file: RepositoryFile): boolean {
  return file.path.endsWith(".css");
}

export interface TextAtLine {
  readonly text: string;
  readonly line: number;
}

export function parseScript(file: RepositoryFile): ts.SourceFile {
  const kind = /\.[jt]sx$/.test(file.path) ? ts.ScriptKind.TSX : undefined;
  return ts.createSourceFile(
    file.path,
    file.content,
    ts.ScriptTarget.Latest,
    true,
    kind,
  );
}

export function lineOf(source: ts.SourceFile, position: number): number {
  return source.getLineAndCharacterOfPosition(position).line + 1;
}

export function descendants(node: ts.Node): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (child: ts.Node): void => {
    found.push(child);
    ts.forEachChild(child, visit);
  };
  ts.forEachChild(node, visit);
  return found;
}

/** String and template text, without comments, identifiers or JSX prose. */
export function literalTexts(source: ts.SourceFile): TextAtLine[] {
  return descendants(source)
    .filter(
      (node) =>
        ts.isStringLiteralLike(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddleOrTemplateTail(node),
    )
    .map((node) => ({
      text: node.text,
      line: lineOf(source, node.getStart(source)),
    }));
}

function tokens(source: ts.SourceFile): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJSDoc(node)) return;
    const children = node.getChildren(source);
    if (children.length === 0) found.push(node);
    for (const child of children) visit(child);
  };
  visit(source);
  return found;
}

/**
 * Every comment, found from token trivia so that comment-like text inside
 * strings, templates and JSX prose is never mistaken for one.
 */
export function scriptComments(source: ts.SourceFile): TextAtLine[] {
  const text = source.text;
  const all = tokens(source);
  const proseStarts = new Set(
    all.filter((token) => ts.isJsxText(token)).map((token) => token.pos),
  );
  const ranges = new Map<number, ts.CommentRange>();
  for (const token of all) {
    if (ts.isJsxText(token)) continue;
    const found = [
      ...(ts.getLeadingCommentRanges(text, token.pos) ?? []),
      ...(proseStarts.has(token.end)
        ? []
        : (ts.getTrailingCommentRanges(text, token.end) ?? [])),
    ];
    for (const range of found) ranges.set(range.pos, range);
  }
  return [...ranges.values()]
    .sort((a, b) => a.pos - b.pos)
    .map((range) => ({
      text: text.slice(range.pos, range.end),
      line: lineOf(source, range.pos),
    }));
}

const CSS_COMMENT = /\/\*[\s\S]*?\*\//g;

export function stylesheetComments(css: string): TextAtLine[] {
  return [...css.matchAll(CSS_COMMENT)].map((match) => ({
    text: match[0],
    line: css.slice(0, match.index).split("\n").length,
  }));
}

/** Blanks comments but keeps line numbers. */
export function stylesheetLines(css: string): TextAtLine[] {
  return css
    .replace(CSS_COMMENT, (comment) => comment.replace(/[^\n]/g, " "))
    .split("\n")
    .map((text, index) => ({ text, line: index + 1 }));
}
