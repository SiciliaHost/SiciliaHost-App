// Controllo del risultato di jest per `npm run verify`: un giro che trova pochi test, o nessuno,
// non è «verde». (In un worktree sotto .claude/ un testMatch con <rootDir> non trovava niente e jest
// usciva comunque con 0: «No tests found, exiting with code 0».)

// SOGLIE: i test delle fondamenta, che nessuna area può togliere. Si ALZANO quando si aggiungono
// test; si abbassano solo togliendoli di proposito.
const MIN_SUITES = 14;
const MIN_TESTS = 230;

/** Ritorna i problemi trovati nel risultato `jest --json` (vuoto = tutto a posto). */
function checkCounts(result, limits = { suites: MIN_SUITES, tests: MIN_TESTS }) {
  if (!result) return ['jest non ha prodotto nessun risultato: nessun test eseguito'];
  const problems = [];
  if (result.numTotalTestSuites < limits.suites) {
    problems.push(`trovate ${result.numTotalTestSuites} suite di test, ne servono almeno ${limits.suites}`);
  }
  if (result.numTotalTests < limits.tests) {
    problems.push(`trovati ${result.numTotalTests} test, ne servono almeno ${limits.tests}`);
  }
  if (result.numRuntimeErrorTestSuites > 0) {
    problems.push(`${result.numRuntimeErrorTestSuites} suite non sono partite`);
  }
  if (result.numPendingTests > 0 && result.numPassedTests + result.numPendingTests < limits.tests) {
    problems.push('troppi test saltati');
  }
  return problems;
}

module.exports = { checkCounts, MIN_SUITES, MIN_TESTS };
