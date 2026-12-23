// La release non deve mai essere firmata con la chiave di debug (pubblica).
const { applyReleaseSigning } = require('../plugins/withReleaseSigning');

const GRADLE = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution!
            signingConfig signingConfigs.debug
        }
    }
}
`;

it('la release usa solo la chiave di caricamento, il debug resta com’è', () => {
  const out: string = applyReleaseSigning(GRADLE);
  expect(out.match(/signingConfig signingConfigs\.debug/g)).toHaveLength(1);
  expect(out).toContain('signingConfig uploadKey.isEmpty() ? null : signingConfigs.release');
  expect(applyReleaseSigning(out)).toBe(out);
});

it('si ferma se il modello di Expo cambia forma', () => {
  expect(() => applyReleaseSigning('android {}')).toThrow('withReleaseSigning');
});
