import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const SOURCE_ROOTS = ["app", "lib", "scripts"];

function sourceFiles(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const absolutePath = path.join(directory, entry);
    if (statSync(absolutePath).isDirectory()) {
      return sourceFiles(absolutePath);
    }
    if (
      !/\.(?:ts|tsx)$/u.test(entry) ||
      /\.(?:test|spec)\.(?:ts|tsx)$/u.test(entry)
    ) {
      return [];
    }
    return [absolutePath];
  });
}

function queryFunctionName(expression) {
  if (ts.isIdentifier(expression)) {
    return expression.text;
  }
  if (ts.isPropertyAccessExpression(expression)) {
    return expression.name.text;
  }
}

function inspectFile(file) {
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const findings = [];

  function addFinding(node, message) {
    const position = source.getLineAndCharacterOfPosition(
      node.getStart(source),
    );
    findings.push({
      file,
      line: position.line + 1,
      message,
    });
  }

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ["query", "queryOne"].includes(queryFunctionName(node.expression) ?? "")
    ) {
      const sql = node.arguments[0];
      if (sql && ts.isTemplateExpression(sql)) {
        addFinding(
          sql,
          "SQL query arguments must not use template interpolation.",
        );
      }
      if (sql && ts.isBinaryExpression(sql)) {
        addFinding(
          sql,
          "SQL query arguments must not use string concatenation.",
        );
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(source);
  return findings;
}

const files = SOURCE_ROOTS.flatMap(sourceFiles);
const findings = files.flatMap(inspectFile);

if (findings.length > 0) {
  console.error("Security scan found unsafe SQL construction:");
  findings.forEach((finding) => {
    console.error(`- ${finding.file}:${finding.line}: ${finding.message}`);
  });
  process.exitCode = 1;
} else {
  console.log(
    `Security scan passed: ${files.length} source files contain no interpolated SQL.`,
  );
}
