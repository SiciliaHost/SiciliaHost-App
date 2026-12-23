// Curiosità lungo il cammino: i testi stanno in `stories.json`, ognuno scritto leggendo la fonte
// citata (i punti su cui si basa sono in `tools/walk-stories/notes.json`).
import { pickFrom, type PickOptions } from './pick';
import data from './stories.json';
import type { Story } from './types';

export type { Story, StoryMemory } from './types';

export const STORIES: readonly Story[] = data;

export const pickStory = (options: PickOptions): Story | null => pickFrom(STORIES, options);
