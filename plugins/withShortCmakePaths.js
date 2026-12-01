// Config plugin, effetto SOLO su Windows: CMake/ninja della build Android si rompono oltre i 260
// caratteri («mkdir(...): No such file or directory», «Filename longer than 260 characters»).
// Servono entrambe le cose:
//  1. le cartelle di lavoro native di ogni modulo vanno in un percorso corto
//     (<unità del progetto>:\shcxx\<hash>, oppure SH_CXX_DIR) invece che in
//     node_modules\<modulo>\android\.cxx. È solo cache: si può cancellare;
//  2. Expo porta CMAKE_OBJECT_PATH_MAX a 1024, che spegne l'accorciamento dei nomi degli oggetti
//     (CMake li ricava dal percorso intero del sorgente): con 0 resta il limite di CMake (250).
const { withGradleProperties, withProjectBuildGradle } = require('expo/config-plugins');

const PROPERTY = 'expo.android.cmakeObjectPathMax';

const MARKER = '// siciliahost: percorsi CMake corti';

const BLOCK = `
${MARKER}
if (System.getProperty('os.name').toLowerCase().contains('windows')) {
  def shortRoot = new File(System.getenv('SH_CXX_DIR') ?: "\${rootDir.toPath().root}shcxx")
  subprojects { sub ->
    ['com.android.application', 'com.android.library'].each { pluginId ->
      sub.plugins.withId(pluginId) {
        sub.androidComponents.finalizeDsl { android ->
          android.externalNativeBuild.cmake.buildStagingDirectory =
            new File(shortRoot, Integer.toHexString(sub.projectDir.absolutePath.hashCode()))
        }
      }
    }
  }
}
`;

function withDefaultObjectPathMax(config) {
  return withGradleProperties(config, (mod) => {
    if (process.platform !== 'win32') return mod;
    mod.modResults = mod.modResults.filter((item) => !(item.type === 'property' && item.key === PROPERTY));
    mod.modResults.push({ type: 'property', key: PROPERTY, value: '0' });
    return mod;
  });
}

function withShortCmakePaths(config) {
  return withProjectBuildGradle(withDefaultObjectPathMax(config), (mod) => {
    const contents = mod.modResults.contents;
    if (contents.includes(MARKER)) return mod;
    // Va registrato prima che gli altri moduli vengano valutati: subito dopo il blocco buildscript.
    const anchor = /^apply plugin: /m;
    if (!anchor.test(contents)) throw new Error('withShortCmakePaths: struttura di android/build.gradle inattesa');
    mod.modResults.contents = contents.replace(anchor, (found) => `${BLOCK}\n${found}`);
    return mod;
  });
}

module.exports = withShortCmakePaths;
