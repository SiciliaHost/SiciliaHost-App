// Il token salvato sul telefono può dire ancora «email non verificata» anche dopo la verifica
// (specifica §9-bis; sul sito: lib/authToken.ts). Se una callable risponde così, si rinnova il
// token e si ritenta una volta sola.
import { toApiError } from '@/api/errors';
import { accountAuth } from '@/api/firebase';

const refreshCurrentToken = async () => {
  const user = accountAuth().currentUser;
  if (!user) throw new Error('nessun utente');
  await user.getIdToken(true);
};

export async function withVerifiedToken<T>(fn: () => Promise<T>, refresh: () => Promise<unknown> = refreshCurrentToken): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (toApiError(error).key !== 'email-not-verified') throw error;
    try {
      await refresh();
    } catch {
      throw error;
    }
    return fn();
  }
}
