import { authProviders, config, type AuthIds } from '@/config';

const none: AuthIds = { googleWebClientId: '', googleIosClientId: '', appleSignIn: false };
const all: AuthIds = { googleWebClientId: 'w.apps.googleusercontent.com', googleIosClientId: 'i.apps.googleusercontent.com', appleSignIn: true };

describe('authProviders', () => {
  it('senza id nasconde tutti i pulsanti', () => {
    expect(authProviders('ios', none)).toEqual({ google: false, apple: false });
    expect(authProviders('android', none)).toEqual({ google: false, apple: false });
  });

  it('su Android Google basta il client id web', () => {
    expect(authProviders('android', { ...none, googleWebClientId: all.googleWebClientId })).toEqual({ google: true, apple: false });
  });

  it('su iOS Google non compare senza Apple (linea guida 4.8)', () => {
    expect(authProviders('ios', { ...all, appleSignIn: false })).toEqual({ google: false, apple: false });
  });

  it('su iOS Google richiede anche il client id iOS', () => {
    expect(authProviders('ios', { ...all, googleIosClientId: '' })).toEqual({ google: false, apple: true });
  });

  it('con tutto configurato iOS li mostra entrambi, Android solo Google', () => {
    expect(authProviders('ios', all)).toEqual({ google: true, apple: true });
    expect(authProviders('android', all)).toEqual({ google: true, apple: false });
  });
});

describe('config', () => {
  it('legge i valori pubblici da app.config.ts', () => {
    expect(config.firebase.projectId).toBe('siciliahostmanager');
    expect(config.firebase.apiKey).not.toBe('');
    expect(config.functionsBaseUrl).toBe('https://us-central1-siciliahostmanager.cloudfunctions.net');
  });
});
