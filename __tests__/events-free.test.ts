import { isFreeEvent } from '@/features/events/list/free';

describe('«gratis» ricavato da priceInfo', () => {
  it.each([
    'Gratis',
    'gratuito',
    'Ingresso libero',
    'ingresso gratuito',
    'Ingresso GRATIS fino a esaurimento posti',
    'Free',
    'Free entry',
    'Entrée libre',
    'Entrée gratuite',
    'Gratuit',
    'Bezpłatne',
    'Wstęp wolny',
    'Wstęp bezpłatny',
    'Wejście wolne',
    'Darmowy wstęp',
    '0 €',
    '€0',
    '€ 0,00',
    '0 euro',
    'Ingresso: 0€',
  ])('«%s» è gratis', (priceInfo) => {
    expect(isFreeEvent(priceInfo)).toBe(true);
  });

  it.each([
    undefined,
    null,
    '',
    '   ',
    '10 €',
    '€10',
    'Biglietti da 12,50 €',
    'Ingresso libero, consumazione 10 €',
    'Gratis per i bambini, adulti 8 €',
    'Gratis under 12',
    'Gratis per i soci',
    'Non gratuito',
    'Not free',
    'Prix libre',
    'Offerta libera',
    'A offerta',
    'Ingresso su prenotazione',
    'Posti liberi',
    '0 posti rimasti',
    '20 zł',
  ])('«%s» non è gratis', (priceInfo) => {
    expect(isFreeEvent(priceInfo)).toBe(false);
  });
});

describe('«gratis» per una fascia d’età', () => {
  it('«gratis fino a 12 anni» non rende gratuito l’evento', () => {
    expect(isFreeEvent('Gratis fino a 12 anni')).toBe(false);
  });
});
