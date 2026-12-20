import { Dexie, type Table } from 'dexie';
import type { ImportedFile } from './imports.ts';

// A database of its own, so that changing it can never touch the student's progress.
const db = new Dexie('learnmusic-files') as Dexie & { files: Table<ImportedFile, string> };
db.version(1).stores({ files: 'id' });

export const readAll = () => db.files.toArray();
export const save = (file: ImportedFile) => db.files.put(file);
export const remove = (id: string) => db.files.delete(id);
