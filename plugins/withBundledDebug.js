// Config plugin: anche la variante debug di Android include il bundle JavaScript.
// Di norma React Native salta il bundle per le varianti "debuggable" (lo serve Metro): l'APK di
// debug aperto sul telefono senza PC mostrerebbe "Unable to load script". Con debuggableVariants
// vuoto il bundle entra nell'APK; se Metro è acceso e raggiungibile, in debug vince comunque Metro.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = 'debuggableVariants = []';

function withBundledDebug(config) {
  return withAppBuildGradle(config, (mod) => {
    const contents = mod.modResults.contents;
    if (contents.includes(`\n    ${MARKER}`)) return mod;
    if (!/^react \{$/m.test(contents)) {
      throw new Error('withBundledDebug: blocco "react {" non trovato in android/app/build.gradle');
    }
    mod.modResults.contents = contents.replace(/^react \{$/m, `react {\n    ${MARKER}`);
    return mod;
  });
}

module.exports = withBundledDebug;
