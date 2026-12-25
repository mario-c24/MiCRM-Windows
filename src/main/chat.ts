import type Database from 'better-sqlite3';

export interface StoredMsg { id: number; role: 'user' | 'assistant'; content: string; created_at: string }

/** Historial del asistente guardado en SQLite (la clave 'conversation' prepara los chats por proyecto). */
export class ChatStore {
  private conversation = 'general';
  constructor(private db: Database.Database) {}
  setProjectId(id:number|null){this.conversation=`project-${id??'none'}`;}
  add(role: 'user' | 'assistant', content: string, conversation = this.conversation) {
    this.db.prepare('INSERT INTO chat_messages(conversation, role, content) VALUES (?,?,?)').run(conversation, role, content.slice(0, 20000));
  }
  history(limit = 60, conversation = this.conversation): StoredMsg[] {
    const rows = this.db.prepare('SELECT id, role, content, created_at FROM chat_messages WHERE conversation=? ORDER BY id DESC LIMIT ?').all(conversation, limit) as StoredMsg[];
    return rows.reverse();
  }
  clear(conversation = this.conversation) { this.db.prepare('DELETE FROM chat_messages WHERE conversation=?').run(conversation); }
}
