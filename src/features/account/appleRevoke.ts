// Revoca del consenso «Accedi con Apple» prima di eliminare l'account (App Review 5.1.1(v),
// specifica §9-bis). `revokeAccessToken` del Firebase JS SDK manda sempre tokenType ACCESS_TOKEN,
// mentre l'accesso nativo di Apple dà un CODICE DI AUTORIZZAZIONE: si chiama la REST di Identity
// Toolkit come fa l'SDK iOS di Firebase (RevokeTokenRequest.swift: providerId, tokenType, token,
// idToken, senza redirectUri, benché la pagina REST lo dica obbligatorio con CODE).
// DA VERIFICARE con un account Apple vero. È un tentativo «best effort»: non lancia mai e non
// blocca l'eliminazione.

const ENDPOINT = 'https://identitytoolkit.googleapis.com/v2/accounts:revokeToken';

export interface AppleRevokeInput {
  /** Chiave web pubblica di Firebase. */
  apiKey: string;
  /** Token Firebase dell'utente ancora esistente. */
  idToken: string;
  authorizationCode: string | null;
  /** Solo su iOS: l'SDK nativo lo manda in questa intestazione. */
  bundleId?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export async function revokeAppleAuthorizationCode({
  apiKey,
  idToken,
  authorizationCode,
  bundleId,
  fetchImpl = fetch,
  timeoutMs = 8000,
}: AppleRevokeInput): Promise<boolean> {
  if (!apiKey || !idToken || !authorizationCode) return false;
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<false>((resolve) => {
    timer = setTimeout(() => {
      abort.abort();
      resolve(false);
    }, timeoutMs);
  });
  const request = (async () => {
    const response = await fetchImpl(`${ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(bundleId ? { 'X-Ios-Bundle-Identifier': bundleId } : {}) },
      body: JSON.stringify({ providerId: 'apple.com', tokenType: 'CODE', token: authorizationCode, idToken }),
      signal: abort.signal,
    });
    return response.ok;
  })().catch(() => false);
  try {
    return await Promise.race([request, expired]);
  } finally {
    clearTimeout(timer);
  }
}
