#!/usr/bin/env node
// Copia in src/site/ i cataloghi e la logica pura del sito, letti dal repo del sito A UN REF FISSATO
// (`git show <ref>:<percorso>`), mai dal suo working tree. Nel repo del sito non scrive nulla.
//
//   npm run sync:site                     rigenera da origin/master
//   npm run sync:site -- --ref <ref>      rigenera da un altro ref
//   npm run sync:check                    verifica che src/site sia identica al ref registrato
//
// Il repo del sito: $SITE_REPO, oppure ../Siciliahost.it (anche partendo da un worktree).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const { extractTypes, stripNamespaces, missingImports, diffTrees } = require('./sync-lib.js');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'site');
const MANIFEST = '_source.json';
const DEFAULT_REF = 'origin/master';

// Namespace dei cataloghi che servono solo al sito (pannello host, pagine di zona per i motori di
// ricerca, metadati SEO). Per riaverne uno basta toglierlo da qui e rifare il sync.
const EXCLUDED_NAMESPACES = ['host', 'zones', 'seo'];
const LANGUAGES = ['it', 'en', 'fr', 'pl'];

// Moduli di logica pura di site/src/lib/, copiati tali e quali.
const MODULES = [
  'types', 'messaging', 'shuttle', 'pricePreview', 'cardPrice', 'bookingPolicy', 'availability',
  'dateRange', 'eventDate', 'eventFilters', 'eventPage', 'localizedText', 'stay', 'stayFilters',
  'searchQuery', 'serviceCatalog', 'services', 'zones', 'mapConfig', 'mapPins', 'mapsUrl',
  'checkoutCountdown', 'authErrors', 'accountErrors',
];

// File da cui si estraggono SOLO i tipi (hanno codice che dipende da Next o dal browser).
const TYPE_ONLY = [
  { from: 'api', to: 'api', names: null },
  {
    from: 'firebase',
    to: 'firebaseTypes',
    names: [
      'CreateBookingInput', 'StayPriceBreakdown', 'CreateBookingResult', 'DepositInstructions',
      'DepositPaymentData', 'GuestHubData', 'AppLanguage', 'MyBooking', 'StartConversationInput',
    ],
  },
];

const git = (repo, ...args) =>
  execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

function findSiteRepo() {
  const candidates = [process.env.SITE_REPO, resolve(ROOT, '..', 'Siciliahost.it')];
  try {
    // In un worktree il repo del sito sta accanto al checkout principale, non accanto al worktree.
    const common = execFileSync('git', ['-C', ROOT, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
    candidates.push(resolve(common, '..', '..', 'Siciliahost.it'));
  } catch {
    // non siamo in un repo git: restano gli altri candidati
  }
  return candidates.filter(Boolean).find((dir) => existsSync(join(dir, '.git'))) ?? null;
}

function generate(repo, sha, ref) {
  const read = (path) => git(repo, 'show', `${sha}:${path}`).replace(/\r\n/g, '\n');
  const header = (path) =>
    `// File copiato dal sito (SiciliaHost, ref ${sha}): ${path}\n// NON modificare a mano: si rigenera con \`npm run sync:site\`.\n`;
  const files = new Map();

  for (const name of MODULES) {
    const path = `site/src/lib/${name}.ts`;
    files.set(`${name}.ts`, header(path) + read(path));
  }
  for (const { from, to, names } of TYPE_ONLY) {
    const path = `site/src/lib/${from}.ts`;
    files.set(`${to}.ts`, `${header(`${path} (solo i tipi)`)}\n${extractTypes(ts, read(path), names)}`);
  }
  for (const language of LANGUAGES) {
    const messages = JSON.parse(read(`site/src/messages/${language}.json`));
    files.set(`messages/${language}.json`, `${JSON.stringify(stripNamespaces(messages, EXCLUDED_NAMESPACES), null, 2)}\n`);
  }

  const unresolved = missingImports(ts, files);
  if (unresolved.length > 0) throw new Error(`Import verso file non copiati: ${unresolved.join(', ')}`);

  // I JSON non ammettono commenti: per loro il ref sta qui.
  const manifest = {
    note: 'Cartella generata da tools/sync-from-site.mjs: file copiati dal sito. Non modificare a mano.',
    ref,
    sha,
    excludedNamespaces: EXCLUDED_NAMESPACES,
    files: [...files.keys()].sort(),
  };
  files.set(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  return files;
}

function readTree(dir) {
  const files = new Map();
  if (!existsSync(dir)) return files;
  const walk = (current) => {
    for (const entry of readdirSync(current)) {
      const path = join(current, entry);
      if (statSync(path).isDirectory()) walk(path);
      else files.set(relative(dir, path).replace(/\\/g, '/'), readFileSync(path, 'utf8'));
    }
  };
  walk(dir);
  return files;
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const refIndex = args.indexOf('--ref');
  const requestedRef = refIndex >= 0 ? args[refIndex + 1] : null;
  const repo = findSiteRepo();

  if (check) {
    if (!repo) {
      console.warn('sync-from-site --check: repo del sito non trovato (normale in CI): controllo saltato.');
      return;
    }
    const manifestPath = join(OUT, MANIFEST);
    if (!existsSync(manifestPath)) throw new Error('src/site non è mai stata generata: npm run sync:site');
    const { sha, ref } = JSON.parse(readFileSync(manifestPath, 'utf8'));
    try {
      git(repo, 'cat-file', '-e', `${sha}^{commit}`);
    } catch {
      throw new Error(`Il commit ${sha} registrato in src/site non esiste in ${repo}.`);
    }
    const problems = diffTrees(generate(repo, sha, ref), readTree(OUT));
    if (problems.length > 0) {
      throw new Error(`src/site diversa dal sito al ref ${sha}:\n  ${problems.join('\n  ')}\nRigenerare con npm run sync:site (mai modificare a mano).`);
    }
    console.log(`sync-from-site --check: src/site allineata al sito (${ref}, ${sha.slice(0, 12)}).`);
    return;
  }

  if (!repo) throw new Error('Repo del sito non trovato: impostare SITE_REPO.');
  if (refIndex >= 0 && !requestedRef) throw new Error('--ref richiede un valore');
  const ref = requestedRef ?? DEFAULT_REF;
  const sha = git(repo, 'rev-parse', '--verify', `${ref}^{commit}`).trim();
  const files = generate(repo, sha, ref);
  rmSync(OUT, { recursive: true, force: true });
  for (const [name, content] of files) {
    const path = join(OUT, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, 'utf8');
  }
  console.log(`sync-from-site: ${files.size} file scritti in src/site dal sito (${ref}, ${sha.slice(0, 12)}).`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
