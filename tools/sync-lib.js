// Logica pura di tools/sync-from-site.mjs (CommonJS: la provano anche i test jest).

// Estrae da un sorgente TypeScript le sole dichiarazioni di tipo esportate (`export interface` /
// `export type`), con i soli import che servono loro. `names` = null: tutte. Nessun codice a
// runtime passa: è così che da lib/api.ts e lib/firebase.ts del sito arrivano solo le forme.
function extractTypes(ts, source, names) {
  const file = ts.createSourceFile('source.ts', source, ts.ScriptTarget.Latest, true);
  const isExported = (node) => node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  const isTypeDecl = (node) => ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node);

  const localTypes = new Set(file.statements.filter(isTypeDecl).map((s) => s.name.text));
  const selected = file.statements.filter(
    (s) => isTypeDecl(s) && isExported(s) && (names === null || names.includes(s.name.text))
  );
  const selectedNames = new Set(selected.map((s) => s.name.text));
  const missing = (names ?? []).filter((name) => !selectedNames.has(name));
  if (missing.length > 0) throw new Error(`Tipi non trovati nel sorgente del sito: ${missing.join(', ')}`);

  const referenced = new Set();
  const leftmost = (node) => (ts.isQualifiedName(node) ? leftmost(node.left) : node);
  const visit = (node) => {
    if (ts.isTypeReferenceNode(node)) referenced.add(leftmost(node.typeName).text);
    if (ts.isExpressionWithTypeArguments(node) && ts.isIdentifier(node.expression)) referenced.add(node.expression.text);
    if (ts.isTypeQueryNode(node)) referenced.add(leftmost(node.exprName).text);
    ts.forEachChild(node, visit);
  };
  selected.forEach(visit);

  const orphans = [...referenced].filter((name) => localTypes.has(name) && !selectedNames.has(name));
  if (orphans.length > 0) {
    throw new Error(`Tipi locali usati ma non estratti (aggiungerli all'elenco): ${orphans.join(', ')}`);
  }

  const imports = [];
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    const used = bindings.elements.filter((el) => referenced.has(el.name.text)).map((el) => el.getText(file).replace(/^type\s+/, ''));
    if (used.length > 0) imports.push(`import type { ${used.join(', ')} } from '${statement.moduleSpecifier.text}';`);
  }

  const bodies = selected.map((s) => source.slice(s.getFullStart(), s.getEnd()).trim());
  return `${[imports.join('\n'), ...bodies].filter(Boolean).join('\n\n')}\n`;
}

function stripNamespaces(messages, excluded) {
  return Object.fromEntries(Object.entries(messages).filter(([namespace]) => !excluded.includes(namespace)));
}

// Ogni import relativo dei file generati deve puntare a un altro file generato.
function missingImports(ts, files) {
  const problems = [];
  for (const [name, content] of files) {
    if (!name.endsWith('.ts')) continue;
    for (const { fileName } of ts.preProcessFile(content, true, true).importedFiles) {
      if (!fileName.startsWith('.')) continue;
      const target = fileName.replace(/^\.\//, '');
      if (!files.has(`${target}.ts`) && !files.has(target)) problems.push(`${name} -> ${fileName}`);
    }
  }
  return problems;
}

const normalize = (text) => text.replace(/\r\n/g, '\n');

// Differenze fra ciò che il ref produce e ciò che sta in src/site (CRLF ignorati).
function diffTrees(expected, actual) {
  const problems = [];
  for (const [name, content] of expected) {
    if (!actual.has(name)) problems.push(`mancante: ${name}`);
    else if (normalize(actual.get(name)) !== normalize(content)) problems.push(`diverso: ${name}`);
  }
  for (const name of actual.keys()) if (!expected.has(name)) problems.push(`in più: ${name}`);
  return problems.sort();
}

module.exports = { extractTypes, stripNamespaces, missingImports, diffTrees, normalize };
