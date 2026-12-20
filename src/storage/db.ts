import { Dexie, type Table } from 'dexie';
import type { Progress } from './progress.ts';

const db = new Dexie('learnmusic') as Dexie & { progress: Table<Progress, string> };
db.version(1).stores({ progress: 'lessonId' });

export const readAll = () => db.progress.toArray();
export const clear = () => db.progress.clear();
export const save = (items: Progress[]) => db.progress.bulkPut(items);
