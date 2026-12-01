# SiciliaHost — app ospiti

L'app per i viaggiatori di [siciliahost.com](https://siciliahost.com) su iOS e Android
(Expo / React Native, TypeScript). Le app per gli host sono altri progetti.

## Per cominciare

```bash
npm ci
npm run verify
```

Serve Node 22.13 o più recente. L'app usa moduli nativi, quindi non gira in Expo Go: si compila
con `expo prebuild`.

- **Android** (Windows, JDK 21 e Android SDK): i comandi sono in [CLAUDE.md](CLAUDE.md).
- **iOS**: si compila su GitHub Actions (workflow `ios`), che salva gli screenshot del
  simulatore come artefatto.

## Dove guardare

- Specifica: [docs/superpowers/specs/2026-12-01-app-ospiti-design.md](docs/superpowers/specs/2026-12-01-app-ospiti-design.md)
- Regole di lavoro, struttura e trappole: [CLAUDE.md](CLAUDE.md)
- `src/site/` è copiata dal repository del sito con `npm run sync:site`: non si modifica a mano.
