// Lo stato della passeggiata per React.
import { useSyncExternalStore } from 'react';

import { walkController } from './instance';

export function useWalk() {
  return useSyncExternalStore(walkController.subscribe, walkController.getSnapshot, walkController.getSnapshot);
}
