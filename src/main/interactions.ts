import type Database from 'better-sqlite3';
import { z } from 'zod';

export const INTERACTION_KINDS = ['nota', 'llamada', 'correo', 'reunion', 'mensaje'] as const;
export const InteractionInput = z.object({
  kind: z.enum(INTERACTION_KINDS),
  summary: z.string().trim().min(1, 'Escribe un resumen').max(2000),
  occurred_at: z.string().regex(/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/, 'Fecha no válida').optional()
});
export interface Interaction { id: number; client_id: number; kind: typeof INTERACTION_KINDS[number]; summary: string; occurred_at: string }

export class InteractionService {
  private projectId: number | null = null;
  constructor(private db: Database.Database) {}
  setProjectId(id:number|null){this.projectId=id;}
  add(clientId: number, input: unknown, actor = 'usuario'): Interaction {
    const d = InteractionInput.parse(input);
    if (!this.db.prepare('SELECT 1 FROM clients WHERE id=? AND project_id IS ? AND deleted_at IS NULL').get(clientId,this.projectId)) throw new Error('Cliente no encontrado');
    return this.db.transaction(() => {
      const r = this.db.prepare(`INSERT INTO interactions(client_id, kind, summary, occurred_at, project_id) VALUES (?,?,?,COALESCE(?, strftime('%Y-%m-%dT%H:%M:%fZ','now')),?)`)
        .run(clientId, d.kind, d.summary, d.occurred_at ?? null,this.projectId);
      const id = Number(r.lastInsertRowid);
      this.db.prepare('INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES (?,?,?,?,?)').run(actor, 'interaction', 'client', clientId, d.kind);
      this.db.prepare(`UPDATE clients SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND project_id IS ?`).run(clientId,this.projectId);
      return this.db.prepare('SELECT id, client_id, kind, summary, occurred_at FROM interactions WHERE id=?').get(id) as Interaction;
    })();
  }
  list(clientId: number, limit = 100): Interaction[] {
    return this.db.prepare('SELECT id, client_id, kind, summary, occurred_at FROM interactions WHERE project_id IS ? AND client_id=? ORDER BY occurred_at DESC, id DESC LIMIT ?').all(this.projectId,clientId, limit) as Interaction[];
  }
  remove(id: number) {
    const r = this.db.prepare('DELETE FROM interactions WHERE id=? AND project_id IS ?').run(id,this.projectId);
    if (r.changes === 0) throw new Error('Interacción no encontrada');
  }
  countSince(isoDate: string): number {
    return (this.db.prepare('SELECT COUNT(*) n FROM interactions WHERE project_id IS ? AND occurred_at >= ?').get(this.projectId,isoDate) as any).n;
  }
}
