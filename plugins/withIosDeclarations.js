// iOS: toglie le dichiarazioni che i pacchetti Expo aggiungono da soli e che l'app non usa. Apple
// respinge le modalità in background senza una funzione che le giustifichi (linea guida 2.5.4), e un
// entitlement in più obbliga ad attivare la stessa capacità sull'App ID.
//  - UIBackgroundModes «fetch»: lo aggiunge expo-task-manager; la guida a piedi usa solo «location».
//  - Accedi con Apple: lo aggiunge expo-apple-authentication solo perché è installato, anche con
//    l'interruttore APPLE_SIGN_IN spento.
// Va messo per PRIMO fra i plugin: i mod girano al contrario, e così agisce per ultimo.
const { withEntitlementsPlist, withInfoPlist } = require('expo/config-plugins');

module.exports = function withIosDeclarations(config, { appleSignIn }) {
  config = withInfoPlist(config, (c) => {
    c.modResults.UIBackgroundModes = (c.modResults.UIBackgroundModes ?? []).filter((m) => m !== 'fetch');
    return c;
  });
  return withEntitlementsPlist(config, (c) => {
    if (!appleSignIn) delete c.modResults['com.apple.developer.applesignin'];
    return c;
  });
};
