// «Gratis»: non c'è un campo apposito, si ricava da `priceInfo` (testo libero scritto da chi
// pubblica l'evento) con un riconoscitore prudente: nel dubbio NON è gratis, perché un evento a
// pagamento dentro «Solo gratis» fa più danno di uno gratuito che manca.

/** Minuscolo, senza accenti (ł → l): le parole si confrontano così, i simboli (€) restano. */
function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'");
}

// Italiano, inglese, francese, polacco. «prix libre» (a offerta) e «offerta libera» NON ci sono.
const FREE_WORDS = new RegExp(
  [
    String.raw`\bgratis\b`,
    String.raw`\bgratuit[oaie]?\b`,
    String.raw`\bgratuites?\b`,
    String.raw`\bfree\b`,
    String.raw`\bbezplatn\w*`,
    String.raw`\bdarmow\w*`,
    String.raw`\b(?:ingresso|entrata|accesso|partecipazione)\s+(?:libero|libera)\b`,
    String.raw`\bentree\s+(?:libre|gratuite?)\b`,
    String.raw`\bwstep\s+wolny\b`,
    String.raw`\bwejscie\s+wolne\b`,
  ].join('|')
);

// «non gratuito», «not free», «pas gratuit», «nie bezplatny».
const NEGATED = /\b(?:non|not|pas|nie)\s+(?:\w+\s+)?(?:gratis|gratuit\w*|free|bezplatn\w*|darmow\w*)/;
// Gratis solo per qualcuno: per gli altri si paga.
const FOR_SOME = /\b(?:under|sotto|fino a\s+\d+\s+anni|bambin\w*|ragazz\w*|minori|kids?|children|enfants|dzieci|over|oltre|soci|members?)\b/;

const AMOUNT_BEFORE = /(?:€|\beur(?:o|os)?\b|\bzl\b|\bpln\b)\s*(\d+(?:[.,]\d+)?)/g;
const AMOUNT_AFTER = /(\d+(?:[.,]\d+)?)\s*(?:€|\beur(?:o|os)?\b|\bzl\b|\bpln\b)/g;

function amounts(text: string): number[] {
  return [...text.matchAll(AMOUNT_BEFORE), ...text.matchAll(AMOUNT_AFTER)].map((match) => Number(match[1].replace(',', '.')));
}

export function isFreeEvent(priceInfo: string | undefined | null): boolean {
  if (!priceInfo) return false;
  const text = plain(priceInfo);
  const found = amounts(text);
  if (found.some((amount) => amount > 0)) return false;
  if (NEGATED.test(text) || FOR_SOME.test(text)) return false;
  // «0 €» e «€0» valgono come «gratis»; il resto lo dicono le parole.
  return found.length > 0 || FREE_WORDS.test(text);
}
