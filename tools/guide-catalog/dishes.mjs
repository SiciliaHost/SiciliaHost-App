// I piatti tipici di `worlds/cibo/data.ts` (stessi id): voce di it.wikipedia e categorie di Commons dove
// cercare le foto. I testi stanno in `dish-texts.mjs`, le foto scelte in `picks.mjs`.
const d = (id, wiki, categories = []) => ({ id, wiki, categories });

export const DISH_SOURCES = [
  d('pani-ca-meusa', 'Pani câ mèusa'),
  d('panelle', 'Panella', ['Panelle']),
  d('crocche', 'Crocchè'),
  d('arancina', 'Arancino', ['Arancini']),
  d('sfincione', 'Sfincione'),
  d('stigghiola', 'Stigghiola'),
  d('frittola', 'Frittola (gastronomia palermitana)'),
  d('quarume', 'Caldume'),
  d('iris', 'Iris (gastronomia)'),
  d('cannolo', 'Cannolo siciliano', ['Cannoli']),
  d('cassata', 'Cassata siciliana', ['Cassata']),
  d('granita', 'Granita', ['Granita siciliana']),
];
