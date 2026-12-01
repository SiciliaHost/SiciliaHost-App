// Le chiavi dei testi non sono tipizzate (use-intl): qui si controlla che quelle scritte nel codice
// dell'area C esistano davvero nel catalogo, e che le quattro lingue abbiano le stesse chiavi.
import fs from 'node:fs';
import path from 'node:path';

import { getMessages } from '@/i18n';
import accountEn from '@/i18n/app/account.en.json';
import accountFr from '@/i18n/app/account.fr.json';
import accountIt from '@/i18n/app/account.it.json';
import accountPl from '@/i18n/app/account.pl.json';

const flatten = (tree: object, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null ? flatten(value, `${prefix}${key}.`) : [`${prefix}${key}`]
  );

function lookup(tree: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (typeof node === 'object' && node !== null ? (node as Record<string, unknown>)[part] : undefined), tree);
}

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

const FEATURE = path.join(__dirname, '..', 'src', 'features', 'account');
const code = sources(FEATURE).map((file) => ({ file: path.relative(FEATURE, file), text: fs.readFileSync(file, 'utf8') }));

describe('testi dell’area C', () => {
  it.each([
    ['en', accountEn],
    ['fr', accountFr],
    ['pl', accountPl],
  ])('%s ha le stesse chiavi dell’italiano', (_language, catalog) => {
    expect(flatten(catalog).sort()).toEqual(flatten(accountIt).sort());
  });

  it('nessuna traduzione è vuota', () => {
    for (const catalog of [accountIt, accountEn, accountFr, accountPl]) {
      for (const key of flatten(catalog)) expect(String(lookup(catalog, key)).trim()).not.toBe('');
    }
  });

  it('ogni chiave scritta per intero nel codice esiste nel catalogo', () => {
    const messages = getMessages('it');
    const missing: string[] = [];
    // Chiavi con prefisso noto, anche dentro t('…'), failed('…') e simili. Quelle con ${…} sono dinamiche.
    const full = /['"`]((?:app\.(?:account|core)|auth|profile|messages|nav)\.[\w.-]+)['"`]/g;
    // Dentro profileMenu.ts le chiavi sono relative: key('accountPreview') = app.account.profile.accountPreview.
    const relative = /\bkey\('(\w+)'\)/g;
    for (const { file, text } of code) {
      for (const match of text.matchAll(full)) if (lookup(messages, match[1]) === undefined) missing.push(`${file}: ${match[1]}`);
      if (file === 'profileMenu.ts') {
        for (const match of text.matchAll(relative)) {
          if (lookup(messages, `app.account.profile.${match[1]}`) === undefined) missing.push(`${file}: app.account.profile.${match[1]}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('le chiavi composte a runtime hanno tutte le varianti', () => {
    const messages = getMessages('it');
    const families: [string, string[]][] = [
      ['profile.status', ['pending_payment', 'awaiting_confirmation', 'confirmed', 'conflict', 'cancelled']],
      ['messages.stay.status', ['pending_payment', 'awaiting_confirmation', 'confirmed', 'conflict', 'cancelled']],
      ['messages.errors', ['empty', 'tooLong', 'rate', 'send', 'unavailable', 'verify', 'ownProperty']],
      ['auth.errors', ['invalidCredentials', 'emailInUse', 'weakPassword', 'invalidEmail', 'tooManyRequests', 'network', 'requiresRecentLogin', 'generic']],
    ];
    for (const [family, keys] of families) {
      for (const key of keys) expect(lookup(messages, `${family}.${key}`)).toBeDefined();
    }
    for (const key of ['network', 'timeout', 'rate-limited', 'unavailable', 'recent-login-required', 'staff-account', 'owns-properties', 'generic']) {
      expect(lookup(messages, `app.core.errors.${key}`)).toBeDefined();
    }
  });
});
