import { Linking } from 'react-native';

import { nativeMapUrl, openMaps, openUrl, safePhoneUrl, safeWebUrl, safeWhatsappUrl, telUrlFromNumber } from '@/features/events/links';

const open = jest.spyOn(Linking, 'openURL');
beforeEach(() => {
  open.mockReset().mockResolvedValue(undefined);
});

describe('link del server: passano solo quelli attesi', () => {
  it('telefono', () => {
    expect(safePhoneUrl('tel:+390000000000')).toBe('tel:+390000000000');
    for (const bad of ['https://male.example', 'javascript:alert(1)', 'tel:*#06#', 'tel:+39 000', '', null, undefined]) {
      expect(safePhoneUrl(bad)).toBeNull();
    }
  });

  it('WhatsApp', () => {
    expect(safeWhatsappUrl('https://wa.me/390000000000')).toBe('https://wa.me/390000000000');
    for (const bad of ['https://wa.me.male.example/39', 'http://wa.me/390000000000', 'https://wa.me/abc', null]) {
      expect(safeWhatsappUrl(bad)).toBeNull();
    }
  });

  it('pagine web: solo http e https', () => {
    expect(safeWebUrl('https://esempio.example/a?b=1')).toBe('https://esempio.example/a?b=1');
    expect(safeWebUrl('http://esempio.example')).toBe('http://esempio.example');
    for (const bad of ['javascript:alert(1)', 'intent://x', 'file:///etc/hosts', 'esempio.example', '', undefined]) {
      expect(safeWebUrl(bad)).toBeNull();
    }
  });

  it('da un numero scritto a mano nasce un link tel:', () => {
    expect(telUrlFromNumber('+39 000 000 0000')).toBe('tel:+390000000000');
    expect(telUrlFromNumber('000-000 000')).toBe('tel:000000000');
    expect(telUrlFromNumber('interno 12')).toBeNull();
  });
});

describe('mappe', () => {
  const place = { coordinates: { lat: 38.1, lng: 13.3 }, address: 'Via di Prova 1, Palermo' };

  it('Apple Mappe su iOS, geo: su Android', () => {
    expect(nativeMapUrl('ios', place)).toBe('https://maps.apple.com/?q=38.1,13.3');
    expect(nativeMapUrl('android', place)).toBe('geo:38.1,13.3?q=38.1,13.3');
  });

  it('senza coordinate cerca l’indirizzo', () => {
    expect(nativeMapUrl('ios', { address: 'Via di Prova 1' })).toBe('https://maps.apple.com/?q=Via%20di%20Prova%201');
    expect(nativeMapUrl('android', { address: 'Via di Prova 1' })).toBe('geo:0,0?q=Via%20di%20Prova%201');
  });

  it('se l’app di mappe non si apre ripiega su Google Maps', async () => {
    open.mockRejectedValueOnce(new Error('nessuna app'));
    await expect(openMaps(place, 'android')).resolves.toBe(true);
    expect(open).toHaveBeenLastCalledWith('https://www.google.com/maps/search/?api=1&query=38.1%2C13.3');
  });
});

describe('openUrl', () => {
  it('non lancia mai', async () => {
    open.mockRejectedValueOnce(new Error('no'));
    await expect(openUrl('https://esempio.example')).resolves.toBe(false);
    await expect(openUrl('https://esempio.example')).resolves.toBe(true);
  });
});
