// Verifica delle licenze di Wikimedia Commons: PURE funzioni (testate) e le chiamate all'API.
// Si accettano solo: pubblico dominio, CC0, CC BY, CC BY-SA. Mai NC, ND, GFDL da sola, «uso corretto».
const UA = 'CityGuideDataBuilder/1.0 (one-off build of open data)';
export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';

export const stripHtml = (html) =>
  String(html ?? '')
    .replace(/<br\s*\/?>/gi, ', ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,]+|[\s,]+$/g, '');

/**
 * Dice se una licenza di Commons è accettata. `short` è LicenseShortName, `code` è il campo License
 * (es. «cc-by-sa-4.0», «pd», «cc0»). Restituisce `{ ok, kind }` con kind pd | cc0 | by | by-sa.
 */
export function classifyLicense(short, code = '') {
  const s = String(short ?? '').trim();
  const c = String(code ?? '').trim().toLowerCase();
  if (/\b(nc|nd)\b|non-?commercial|no.?deriv|fair use|gfdl|copyrighted|all rights reserved/i.test(`${s} ${c}`)) return { ok: false, kind: null };
  if (/^cc0/i.test(s) || /^cc-zero$|^cc0/.test(c)) return { ok: true, kind: 'cc0' };
  if (/^public domain/i.test(s) || /^pd($|[-\s])/i.test(s) || /^pd($|-)/.test(c) || c === 'pd') return { ok: true, kind: 'pd' };
  if (/^cc[ -]by-sa[ -]\d(\.\d)?([ -][a-z]{2,3})?$/i.test(s)) return { ok: true, kind: 'by-sa' };
  if (/^cc[ -]by[ -]\d(\.\d)?([ -][a-z]{2,3})?$/i.test(s)) return { ok: true, kind: 'by' };
  return { ok: false, kind: null };
}

export async function api(params, base = COMMONS_API) {
  const url = `${base}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
    if (res.status === 429 || res.status >= 500) {
      const wait = Math.min(120, Math.max(Number(res.headers.get('retry-after')) || 0, 10 * (attempt + 1)));
      console.log(`  (limite di richieste: attendo ${wait} s)`);
      await new Promise((r) => setTimeout(r, wait * 1000 + 500));
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    await new Promise((r) => setTimeout(r, 350));
    return res.json();
  }
  throw new Error(`troppi tentativi: ${url}`);
}

/** Legge info e licenza dei file indicati (titoli «File:…»), con miniature alle larghezze date. */
export async function fileInfo(titles, widths = [960]) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 20) {
    const chunk = titles.slice(i, i + 20);
    const byWidth = {};
    for (const width of widths) {
      byWidth[width] = await api({ action: 'query', titles: chunk.join('|'), prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(width), redirects: '1' });
    }
    for (const page of byWidth[widths[0]].query?.pages ?? []) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const meta = info.extmetadata ?? {};
      const val = (k) => meta[k]?.value;
      const lic = classifyLicense(val('LicenseShortName'), val('License'));
      const thumbs = {};
      for (const width of widths) {
        const pg = (byWidth[width].query?.pages ?? []).find((x) => x.title === page.title);
        thumbs[width] = pg?.imageinfo?.[0]?.thumburl ?? null;
      }
      out.set(page.title, {
        title: page.title,
        descriptionUrl: info.descriptionurl,
        width: info.width,
        height: info.height,
        mime: info.mime,
        thumbs,
        author: stripHtml(val('Artist')) || stripHtml(val('Credit')),
        licenseName: val('LicenseShortName') ?? '',
        licenseCode: val('License') ?? '',
        licenseUrl: val('LicenseUrl') ?? '',
        licenseKind: lic.kind,
        licenseOk: lic.ok,
        nonFree: String(val('NonFree') ?? '').toLowerCase() === 'true',
        date: stripHtml(val('DateTimeOriginal')) || stripHtml(val('DateTime')),
      });
    }
  }
  return out;
}

/** Un file è usabile se la licenza passa, è una foto (jpeg), larga abbastanza, e (se CC BY*) ha un autore. */
export function usable(info) {
  if (!info || !info.licenseOk || info.nonFree) return false;
  if (!/^image\/jpeg$/.test(info.mime)) return false;
  if (info.width < 900 || info.height < 500) return false;
  if ((info.licenseKind === 'by' || info.licenseKind === 'by-sa') && !info.author) return false;
  if (info.licenseKind !== 'cc0' && info.licenseKind !== 'pd' && !info.licenseUrl) return false;
  return true;
}
