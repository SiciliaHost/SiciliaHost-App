// Il task degli aggiornamenti di posizione. Va definito a livello di modulo e importato all'avvio
// dell'app (src/app/_layout.tsx): Android lo può eseguire anche senza nessuna schermata montata.
import type { LocationObject } from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { toFix, WALK_TASK } from './expo';
import { walkController } from './instance';

TaskManager.defineTask<{ locations?: LocationObject[] }>(WALK_TASK, async ({ data, error }) => {
  // Un errore (posizione spenta, permesso tolto) si legge dal sistema, non dal suo testo.
  if (error) await walkController.check();
  // Anche senza posizioni: se non c'è una passeggiata, gli aggiornamenti si spengono.
  await walkController.handleFixes((data?.locations ?? []).map(toFix));
});
