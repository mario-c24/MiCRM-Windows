import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Note, SavedDocument } from '../shared/types';

export const DocumentInput = z.object({
  name: z.string().trim().min(1).max(180),
  format: z.enum(['txt', 'md', 'csv', 'json']),
  content: z.string().min(1).max(200_000)
});
export const NoteInput = z.object({
  title: z.string().trim().min(1, 'Escribe un título').max(180),
  body: z.string().max(10_000).default(''),
  due_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional()
});

export class WorkspaceService {
  constructor(private db: Database.Database) {}
  listDocuments(): SavedDocument[] {
    return this.db.prepare('SELECT id,name,format,content,size_bytes,created_at FROM documents ORDER BY created_at DESC,id DESC').all() as SavedDocument[];
  }
  addDocument(input: unknown): SavedDocument {
    const d = DocumentInput.parse(input);
    const bytes = Buffer.byteLength(d.content, 'utf8');
    if (bytes > 200_000) throw new Error('El documento supera el límite de 200 KB');
    const r = this.db.prepare('INSERT INTO documents(name,format,content,size_bytes) VALUES (?,?,?,?)').run(d.name, d.format, d.content, bytes);
    return this.db.prepare('SELECT id,name,format,content,size_bytes,created_at FROM documents WHERE id=?').get(Number(r.lastInsertRowid)) as SavedDocument;
  }
  getDocument(id: number): SavedDocument {
    const d = this.db.prepare('SELECT id,name,format,content,size_bytes,created_at FROM documents WHERE id=?').get(id) as SavedDocument | undefined;
    if (!d) throw new Error('Documento no encontrado');
    return d;
  }
  removeDocument(id: number): void {
    const r = this.db.prepare('DELETE FROM documents WHERE id=?').run(id);
    if (!r.changes) throw new Error('Documento no encontrado');
  }
  listNotes(): Note[] {
    return (this.db.prepare('SELECT id,title,body,due_at,completed,created_at,updated_at FROM notes ORDER BY completed,due_at IS NULL,due_at,updated_at DESC').all() as any[])
      .map(n => ({ ...n, completed: !!n.completed }));
  }
  saveNote(input: unknown, id?: number): Note {
    const d = NoteInput.parse(input);
    if (id) {
      const r = this.db.prepare(`UPDATE notes SET title=?,body=?,due_at=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`).run(d.title, d.body, d.due_at ?? null, id);
      if (!r.changes) throw new Error('Nota no encontrada');
      this.db.prepare("INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES ('usuario','update','note',?,?)").run(id, d.title);
      return this.listNotes().find(n => n.id === id)!;
    }
    const r = this.db.prepare('INSERT INTO notes(title,body,due_at) VALUES (?,?,?)').run(d.title, d.body, d.due_at ?? null);
    const newId = Number(r.lastInsertRowid);
    this.db.prepare("INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES ('usuario','create','note',?,?)").run(newId, d.title);
    return this.listNotes().find(n => n.id === newId)!;
  }
  setNoteDone(id: number, completed: boolean): void {
    const r = this.db.prepare("UPDATE notes SET completed=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(completed ? 1 : 0, id);
    if (!r.changes) throw new Error('Nota no encontrada');
  }
  removeNote(id: number): void {
    const r = this.db.prepare('DELETE FROM notes WHERE id=?').run(id);
    if (!r.changes) throw new Error('Nota no encontrada');
  }
}
