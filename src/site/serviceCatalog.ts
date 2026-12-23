// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/serviceCatalog.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/serviceCatalog.ts
// Il vocabolario condiviso dei servizi. Le chiavi sono le stesse del server
// (functions/src/properties/serviceCatalog.ts), dell'app (ServiceCatalog.kt) e dei cataloghi
// messages/*.json (`services.*`): aggiungerne una qui significa aggiungerla anche lì (il test lo controlla).
// L'ordine di inserimento è l'ordine in cui compaiono nell'editor.
export const SERVICE_CATEGORIES = [
  'kitchen',
  'bathroom',
  'bedroom',
  'climate',
  'entertainment',
  'outdoor',
  'work',
  'family',
  'safety',
] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const SERVICE_CATALOG: Record<string, ServiceCategory> = {
  // kitchen
  kitchen: 'kitchen',
  refrigerator: 'kitchen',
  freezer: 'kitchen',
  oven: 'kitchen',
  stove: 'kitchen',
  microwave: 'kitchen',
  dishwasher: 'kitchen',
  coffee_machine: 'kitchen',
  moka: 'kitchen',
  kettle: 'kitchen',
  toaster: 'kitchen',
  cookware: 'kitchen',
  dishes_cutlery: 'kitchen',
  wine_glasses: 'kitchen',
  dining_table: 'kitchen',
  // bathroom
  hair_dryer: 'bathroom',
  shower: 'bathroom',
  bathtub: 'bathroom',
  bidet: 'bathroom',
  towels: 'bathroom',
  toiletries: 'bathroom',
  washing_machine: 'bathroom',
  dryer: 'bathroom',
  // bedroom
  bed_linen: 'bedroom',
  iron: 'bedroom',
  clothes_rack: 'bedroom',
  wardrobe: 'bedroom',
  extra_blankets: 'bedroom',
  blackout_curtains: 'bedroom',
  mosquito_nets: 'bedroom',
  // climate
  air_conditioning: 'climate',
  heating: 'climate',
  fan: 'climate',
  fireplace: 'climate',
  // entertainment
  tv: 'entertainment',
  streaming: 'entertainment',
  sound_system: 'entertainment',
  books: 'entertainment',
  board_games: 'entertainment',
  // outdoor
  terrace_balcony: 'outdoor',
  garden: 'outdoor',
  pool: 'outdoor',
  bbq: 'outdoor',
  outdoor_furniture: 'outdoor',
  sea_view: 'outdoor',
  mountain_view: 'outdoor',
  beach_gear: 'outdoor',
  outdoor_shower: 'outdoor',
  parking: 'outdoor',
  // work
  wifi: 'work',
  workspace: 'work',
  printer: 'work',
  // family
  crib: 'family',
  high_chair: 'family',
  baby_bath: 'family',
  safety_gates: 'family',
  toys: 'family',
  // safety
  smoke_detector: 'safety',
  co_detector: 'safety',
  fire_extinguisher: 'safety',
  first_aid_kit: 'safety',
  safe: 'safety',
};

export function isCatalogKey(key: unknown): key is string {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(SERVICE_CATALOG, key);
}
