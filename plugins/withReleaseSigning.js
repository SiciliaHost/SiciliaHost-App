// Config plugin: firma della variante release di Android con la chiave di caricamento di Google Play.
// La chiave e le password stanno FUORI dal repo, in ~/.android-keys/siciliahost-app/keystore.properties
// (storeFile, storePassword, keyAlias, keyPassword; altro percorso con SICILIAHOST_KEYSTORE_PROPERTIES).
// Senza quel file la release resta NON firmata: mai con la chiave di debug, che è pubblica.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// @siciliahost release-signing';

const LOAD = `${MARKER}
def uploadKeyFile = new File(System.getenv('SICILIAHOST_KEYSTORE_PROPERTIES') ?: "\${System.getProperty('user.home')}/.android-keys/siciliahost-app/keystore.properties")
def uploadKey = new Properties()
if (uploadKeyFile.exists()) uploadKeyFile.withReader('UTF-8') { uploadKey.load(it) }

android {`;

const CONFIG = `    signingConfigs {
        if (!uploadKey.isEmpty()) {
            release {
                storeFile file(uploadKey['storeFile'])
                storePassword uploadKey['storePassword']
                keyAlias uploadKey['keyAlias']
                keyPassword uploadKey['keyPassword']
            }
        }`;

function applyReleaseSigning(contents) {
  if (contents.includes(MARKER)) return contents;
  const release = /(\n {8}release \{[^}]*?)signingConfig signingConfigs\.debug/;
  if (!/^android \{$/m.test(contents) || !/^ {4}signingConfigs \{$/m.test(contents) || !release.test(contents)) {
    throw new Error('withReleaseSigning: android/app/build.gradle ha una forma inattesa');
  }
  return contents
    .replace(release, '$1signingConfig uploadKey.isEmpty() ? null : signingConfigs.release')
    .replace(/^ {4}signingConfigs \{$/m, () => CONFIG)
    .replace(/^android \{$/m, () => LOAD);
}

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = applyReleaseSigning(mod.modResults.contents);
    return mod;
  });
module.exports.applyReleaseSigning = applyReleaseSigning;
