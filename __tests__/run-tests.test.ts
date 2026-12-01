const { checkCounts, MIN_SUITES, MIN_TESTS } = require('../tools/run-tests-lib');

const ok = { numTotalTestSuites: MIN_SUITES, numTotalTests: MIN_TESTS, numRuntimeErrorTestSuites: 0, numPendingTests: 0, numPassedTests: MIN_TESTS };

describe('controllo del numero di test di verify', () => {
  it('passa con i test delle fondamenta', () => {
    expect(checkCounts(ok)).toEqual([]);
  });

  it('passa con più test (le aree ne aggiungono)', () => {
    expect(checkCounts({ ...ok, numTotalTestSuites: 20, numTotalTests: 400, numPassedTests: 400 })).toEqual([]);
  });

  it('«No tests found» non è un giro verde', () => {
    expect(checkCounts(null)).toEqual(['jest non ha prodotto nessun risultato: nessun test eseguito']);
    expect(checkCounts({ ...ok, numTotalTestSuites: 0, numTotalTests: 0, numPassedTests: 0 })).toHaveLength(2);
  });

  it('pochi test sono un problema anche se passano', () => {
    expect(checkCounts({ ...ok, numTotalTests: MIN_TESTS - 1 })).toEqual([`trovati ${MIN_TESTS - 1} test, ne servono almeno ${MIN_TESTS}`]);
  });

  it('una suite che non parte è un problema', () => {
    expect(checkCounts({ ...ok, numRuntimeErrorTestSuites: 1 })).toEqual(['1 suite non sono partite']);
  });
});
