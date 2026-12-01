import en from '@/i18n/app/events.en.json';
import fr from '@/i18n/app/events.fr.json';
import it_ from '@/i18n/app/events.it.json';
import pl from '@/i18n/app/events.pl.json';
import { supportErrorKey } from '@/features/events/forms/support';
import { proposalErrorKey } from '@/features/events/forms/proposal';
import { getMessages } from '@/i18n/messages';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((out, [key, value]) => {
    const path = `${prefix}${key}`;
    return Object.assign(out, typeof value === 'string' ? { [path]: value } : flatten(value, `${path}.`));
  }, {});
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)/g)].map((m) => m[1]).filter((v, i, a) => a.indexOf(v) === i).sort();

const italian = flatten(it_ as Tree);

describe('testi dell’area D', () => {
  it.each([
    ['en', en],
    ['fr', fr],
    ['pl', pl],
  ])('%s ha le stesse chiavi e gli stessi segnaposto dell’italiano', (_language, catalog) => {
    const other = flatten(catalog as Tree);
    expect(Object.keys(other).sort()).toEqual(Object.keys(italian).sort());
    for (const key of Object.keys(italian)) {
      expect({ key, vars: placeholders(other[key]) }).toEqual({ key, vars: placeholders(italian[key]) });
      expect(other[key].trim()).not.toBe('');
    }
  });

  it('ogni chiave d’errore dei moduli esiste nei cataloghi, in tutte le lingue', () => {
    const codes = ['title', 'date_past', 'rate_limited', 'too_many_pending', 'network', 'sconosciuto'];
    const keys = [...codes.map(proposalErrorKey), ...['name', 'email', 'message', 'rate_limited', 'send_failed', 'x'].map(supportErrorKey)];
    for (const language of ['it', 'en', 'fr', 'pl'] as const) {
      const messages = flatten(getMessages(language) as unknown as Tree);
      for (const key of keys) expect({ language, key, found: typeof messages[key] }).toEqual({ language, key, found: 'string' });
    }
  });
});
