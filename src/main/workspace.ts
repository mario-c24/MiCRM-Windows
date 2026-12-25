import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Note, SavedDocument, Project } from '../shared/types';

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
  private projectId: number | null = null;
  constructor(private db: Database.Database) {}
  setProjectId(id:number|null){this.projectId=id;}
  listProjects(): Project[] { return this.db.prepare('SELECT id,name,kind,purpose,accounting_focus,created_at FROM projects ORDER BY id').all() as Project[]; }
  activeProject(): number | null { const r = this.db.prepare("SELECT value FROM project_settings WHERE key='active_project'").get() as {value:string}|undefined; return r ? Number(r.value) : null; }
  saveProject(input: unknown): Project {
    const d = z.object({ id:z.number().int().positive().optional(), name:z.string().trim().min(1).max(120), kind:z.enum(['personal','empresa']), purpose:z.string().trim().min(8).max(2000), accounting_focus:z.string().max(1000).default('') }).parse(input);
    if (d.id) { const r=this.db.prepare('UPDATE projects SET name=?,kind=?,purpose=?,accounting_focus=? WHERE id=?').run(d.name,d.kind,d.purpose,d.accounting_focus,d.id); if(!r.changes)throw new Error('Proyecto no encontrado'); return this.listProjects().find(p=>p.id===d.id)!; }
    const r=this.db.prepare('INSERT INTO projects(name,kind,purpose,accounting_focus) VALUES (?,?,?,?)').run(d.name,d.kind,d.purpose,d.accounting_focus); const id=Number(r.lastInsertRowid); this.setActiveProject(id);
    // Adopta registros preexistentes al primer proyecto configurado.
    if(this.db.prepare('SELECT COUNT(*) n FROM projects').get() && this.db.prepare('SELECT COUNT(*) n FROM clients WHERE project_id IS NULL').get()){
      for(const table of ['clients','documents','notes','chat_messages'])this.db.prepare(`UPDATE ${table} SET project_id=? WHERE project_id IS NULL`).run(id);
      this.db.prepare('UPDATE interactions SET project_id=? WHERE project_id IS NULL').run(id);
    }
    return this.listProjects().find(p=>p.id===id)!;
  }
  setActiveProject(id: number | null): void {
    if(id!==null && !this.db.prepare('SELECT id FROM projects WHERE id=?').get(id))throw new Error('Proyecto no encontrado');
    if(id===null)this.db.prepare("DELETE FROM project_settings WHERE key='active_project'").run(); else this.db.prepare("INSERT INTO project_settings(key,value) VALUES ('active_project',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(id));
    this.projectId=id;
  }
  removeProject(id:number):void {
    const p=this.db.prepare('SELECT id FROM projects WHERE id=?').get(id);if(!p)throw new Error('Proyecto no encontrado');
    const hasData=['clients','interactions','documents','notes','chat_messages'].some(t=>(this.db.prepare(`SELECT 1 FROM ${t} WHERE project_id=? LIMIT 1`).get(id)));
    if(hasData)throw new Error('No se puede eliminar un proyecto que contiene registros. Primero exporta o quita sus datos.');
    this.db.prepare('DELETE FROM projects WHERE id=?').run(id);if(this.activeProject()===id)this.setActiveProject(this.listProjects()[0]?.id??null);
  }
  listDocuments(): SavedDocument[] {
    return this.db.prepare('SELECT id,name,format,content,size_bytes,created_at FROM documents WHERE project_id IS ? ORDER BY created_at DESC,id DESC').all(this.projectId) as SavedDocument[];
  }
  addDocument(input: unknown): SavedDocument {
    const d = DocumentInput.parse(input);
    const bytes = Buffer.byteLength(d.content, 'utf8');
    if (bytes > 200_000) throw new Error('El documento supera el límite de 200 KB');
    const r = this.db.prepare('INSERT INTO documents(name,format,content,size_bytes,project_id) VALUES (?,?,?,?,?)').run(d.name, d.format, d.content, bytes,this.projectId);
    return this.db.prepare('SELECT id,name,format,content,size_bytes,created_at FROM documents WHERE id=?').get(Number(r.lastInsertRowid)) as SavedDocument;
  }
  getDocument(id: number): SavedDocument {
    const d = this.db.prepare('SELECT id,name,format,content,size_bytes,created_at FROM documents WHERE id=? AND project_id IS ?').get(id,this.projectId) as SavedDocument | undefined;
    if (!d) throw new Error('Documento no encontrado');
    return d;
  }
  removeDocument(id: number): void {
    const r = this.db.prepare('DELETE FROM documents WHERE id=? AND project_id IS ?').run(id,this.projectId);
    if (!r.changes) throw new Error('Documento no encontrado');
  }
  listNotes(): Note[] {
    return (this.db.prepare('SELECT id,title,body,due_at,completed,created_at,updated_at FROM notes WHERE project_id IS ? ORDER BY completed,due_at IS NULL,due_at,updated_at DESC').all(this.projectId) as any[])
      .map(n => ({ ...n, completed: !!n.completed }));
  }
  saveNote(input: unknown, id?: number): Note {
    const d = NoteInput.parse(input);
    if (id) {
      const r = this.db.prepare(`UPDATE notes SET title=?,body=?,due_at=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND project_id IS ?`).run(d.title, d.body, d.due_at ?? null, id,this.projectId);
      if (!r.changes) throw new Error('Nota no encontrada');
      this.db.prepare("INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES ('usuario','update','note',?,?)").run(id, d.title);
      return this.listNotes().find(n => n.id === id)!;
    }
    const r = this.db.prepare('INSERT INTO notes(title,body,due_at,project_id) VALUES (?,?,?,?)').run(d.title, d.body, d.due_at ?? null,this.projectId);
    const newId = Number(r.lastInsertRowid);
    this.db.prepare("INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES ('usuario','create','note',?,?)").run(newId, d.title);
    return this.listNotes().find(n => n.id === newId)!;
  }
  setNoteDone(id: number, completed: boolean): void {
    const r = this.db.prepare("UPDATE notes SET completed=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND project_id IS ?").run(completed ? 1 : 0, id,this.projectId);
    if (!r.changes) throw new Error('Nota no encontrada');
  }
  removeNote(id: number): void {
    const r = this.db.prepare('DELETE FROM notes WHERE id=? AND project_id IS ?').run(id,this.projectId);
    if (!r.changes) throw new Error('Nota no encontrada');
  }
}
