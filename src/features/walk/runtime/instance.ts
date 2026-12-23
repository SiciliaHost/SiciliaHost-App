// L'unica istanza della passeggiata: schermate e task in background importano questa.
import { createWalkController } from './controller';
import * as ports from './expo';
import type { PickStory } from './types';

/** Finché le curiosità (`../stories`) non sono collegate, non si racconta nulla. */
const pickStory: PickStory = () => null;

export const walkController = createWalkController({
  location: ports.location,
  notifications: ports.notifications,
  speech: ports.speech,
  preferences: ports.preferences,
  pickStory,
  now: () => Date.now(),
  isForeground: ports.isForeground,
  whenForeground: ports.whenForeground,
});
