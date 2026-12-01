import { redirectSystemPath } from '@/app/+native-intent';
import { rewriteSitePath } from '@/linking/rewrite';
import appConfig from '../app.config';

describe('rewriteSitePath', () => {
  it.each([
    ['https://siciliahost.com/it/property/abc123', '/casa/abc123'],
    ['https://www.siciliahost.com/pl/property/abc123?checkIn=2027-01-02', '/casa/abc123?checkIn=2027-01-02'],
    ['https://siciliahost.com/en/eventi', '/eventi'],
    ['https://siciliahost.com/fr/eventi/proponi', '/eventi/proponi'],
    ['https://siciliahost.com/it/eventi/e1/festa-di-prova-palermo', '/eventi/e1'],
    ['https://siciliahost.com/it/eventi/e1/', '/eventi/e1'],
    ['https://siciliahost.com/it/pagamento/b1?t=segreto%3D1', '/pagamento/b1?t=segreto%3D1'],
    ['https://siciliahost.com/guest/CODICE', '/guest/CODICE'],
    ['https://siciliahost.com/it/case-vacanza/mondello', '/zona/mondello'],
    ['https://siciliahost.com/it', '/'],
    ['/it/property/abc', '/casa/abc'],
    ['siciliahost://it/property/abc', '/casa/abc'],
  ])('%s -> %s', (input, expected) => {
    expect(rewriteSitePath(input)).toBe(expected);
  });

  it.each([
    'siciliahost://dev/formati',
    'siciliahost://casa/abc',
    '/casa/abc',
    'https://esempio.com/it/property/abc',
    'https://siciliahost.com/it/qualcosa-di-nuovo',
    'https://siciliahost.com/invito/CODICE',
    '',
  ])('lascia invariato %s', (input) => {
    expect(rewriteSitePath(input)).toBe(input);
  });

  it('+native-intent usa la stessa regola', () => {
    expect(redirectSystemPath({ path: 'https://siciliahost.com/it/property/x', initial: true })).toBe('/casa/x');
  });
});

describe('link dichiarati in app.config', () => {
  it('Android verifica esattamente i percorsi della specifica, per ogni lingua e host', () => {
    const [filter] = appConfig.android!.intentFilters!;
    expect(filter.autoVerify).toBe(true);
    const data = filter.data as { host: string; pathPrefix: string }[];
    expect(data).toHaveLength(2 * (1 + 4 * 3));
    for (const host of ['siciliahost.com', 'www.siciliahost.com']) {
      for (const prefix of ['/guest/', '/it/property/', '/pl/eventi', '/fr/pagamento/']) {
        expect(data).toContainEqual({ scheme: 'https', host, pathPrefix: prefix });
      }
    }
    expect(data.some((entry) => entry.pathPrefix.startsWith('/invito'))).toBe(false);
  });

  it('ogni percorso dichiarato diventa una rotta dell’app', () => {
    const [filter] = appConfig.android!.intentFilters!;
    for (const { pathPrefix } of filter.data as { pathPrefix: string }[]) {
      const sample = `https://siciliahost.com${pathPrefix}${pathPrefix.endsWith('/') ? 'x' : ''}`;
      expect(rewriteSitePath(sample)).toMatch(/^\/(guest|casa|eventi|pagamento)/);
    }
  });

  it('iOS dichiara il dominio e lo schema è siciliahost', () => {
    expect(appConfig.ios!.associatedDomains).toEqual(['applinks:siciliahost.com', 'applinks:www.siciliahost.com']);
    expect(appConfig.scheme).toBe('siciliahost');
  });
});
