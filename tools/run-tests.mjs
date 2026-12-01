#!/usr/bin/env node
// Esegue jest per `npm run verify` e fallisce se i test trovati sono troppo pochi (vedi
// run-tests-lib.js). Per provare un solo file si usa `npm test -- <file>`, che non ha la soglia.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { checkCounts } = require('./run-tests-lib.js');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jest = join(dirname(require.resolve('jest/package.json', { paths: [ROOT] })), 'bin', 'jest.js');
const scratch = mkdtempSync(join(tmpdir(), 'siciliahost-jest-'));
const outputFile = join(scratch, 'result.json');

try {
  const run = spawnSync(process.execPath, [jest, '--ci', '--json', `--outputFile=${outputFile}`], { cwd: ROOT, stdio: 'inherit' });
  if (run.status !== 0) process.exit(run.status ?? 1);

  const result = existsSync(outputFile) ? JSON.parse(readFileSync(outputFile, 'utf8')) : null;
  const problems = checkCounts(result);
  if (problems.length > 0) {
    console.error(`\nverify: i test non bastano — ${problems.join('; ')}.`);
    console.error(`Cartella: ${ROOT}\nSe è un worktree sotto .claude/, controllare testMatch e testPathIgnorePatterns in jest.config.js.`);
    process.exit(1);
  }
  console.log(`\nverify: ${result.numTotalTests} test in ${result.numTotalTestSuites} suite, tutti eseguiti.`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
