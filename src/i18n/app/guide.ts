// Cataloghi della Guida di Palermo, montati in `app.guide`: i testi comuni (`guide.<lingua>.json`) e,
// sotto `worlds.<mondo>`, quelli di ciascun sottomondo (`guide-<mondo>.<lingua>.json`). Ogni
// sessione che lavora su un mondo modifica solo il proprio file: qui non serve toccare nulla.
import aeroportoEn from './guide-aeroporto.en.json';
import aeroportoFr from './guide-aeroporto.fr.json';
import aeroportoIt from './guide-aeroporto.it.json';
import aeroportoPl from './guide-aeroporto.pl.json';
import ciboEn from './guide-cibo.en.json';
import ciboFr from './guide-cibo.fr.json';
import ciboIt from './guide-cibo.it.json';
import ciboPl from './guide-cibo.pl.json';
import giteEn from './guide-gite.en.json';
import giteFr from './guide-gite.fr.json';
import giteIt from './guide-gite.it.json';
import gitePl from './guide-gite.pl.json';
import museiEn from './guide-musei.en.json';
import museiFr from './guide-musei.fr.json';
import museiIt from './guide-musei.it.json';
import museiPl from './guide-musei.pl.json';
import numeriEn from './guide-numeri.en.json';
import numeriFr from './guide-numeri.fr.json';
import numeriIt from './guide-numeri.it.json';
import numeriPl from './guide-numeri.pl.json';
import spiaggeEn from './guide-spiagge.en.json';
import spiaggeFr from './guide-spiagge.fr.json';
import spiaggeIt from './guide-spiagge.it.json';
import spiaggePl from './guide-spiagge.pl.json';
import exploreEn from './guide-explore.en.json';
import exploreFr from './guide-explore.fr.json';
import exploreIt from './guide-explore.it.json';
import explorePl from './guide-explore.pl.json';
import guideEn from './guide.en.json';
import guideFr from './guide.fr.json';
import guideIt from './guide.it.json';
import guidePl from './guide.pl.json';

import type { AppLanguage } from '../languages';

export const guideCatalogs: Record<AppLanguage, object> = {
  it: { ...guideIt, ...exploreIt, worlds: { aeroporto: aeroportoIt, spiagge: spiaggeIt, cibo: ciboIt, musei: museiIt, gite: giteIt, numeri: numeriIt } },
  en: { ...guideEn, ...exploreEn, worlds: { aeroporto: aeroportoEn, spiagge: spiaggeEn, cibo: ciboEn, musei: museiEn, gite: giteEn, numeri: numeriEn } },
  fr: { ...guideFr, ...exploreFr, worlds: { aeroporto: aeroportoFr, spiagge: spiaggeFr, cibo: ciboFr, musei: museiFr, gite: giteFr, numeri: numeriFr } },
  pl: { ...guidePl, ...explorePl, worlds: { aeroporto: aeroportoPl, spiagge: spiaggePl, cibo: ciboPl, musei: museiPl, gite: gitePl, numeri: numeriPl } },
};
