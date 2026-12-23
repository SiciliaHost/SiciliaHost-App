// L'unica istanza della passeggiata: schermate e task in background importano questa.
import { pickStory } from '../stories';
import { createWalkController } from './controller';
import * as ports from './expo';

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
