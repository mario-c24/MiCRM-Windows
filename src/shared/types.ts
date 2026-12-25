export const CLIENT_STATUSES = ['nuevo','potencial','activo','recurrente','inactivo','preferencial','pendiente_seguimiento'] as const;
export type ClientStatus = typeof CLIENT_STATUSES[number];
export interface Client {
  id: number; name: string; company: string | null; email: string | null; phone: string | null;
  status: ClientStatus; tags: string[]; notes: string | null; next_followup: string | null;
  created_at: string; updated_at: string;
}
export interface StorageInfo { root: string; totalBytes: number; modules: Record<string, number>; }

export const INTERACTION_KINDS = ['nota', 'llamada', 'correo', 'reunion', 'mensaje'] as const;
export interface Interaction { id: number; client_id: number; kind: typeof INTERACTION_KINDS[number]; summary: string; occurred_at: string }
export interface ActivityRow { at: string; action: string; client: string | null; detail: string | null }
export interface Stats {
  total: number; byStatus: Record<string, number>; followups: Client[]; overdue: number;
  monthly: { month: string; count: number }[]; recent: ActivityRow[]; interactions30: number;
}
export interface ChatRow { id: number; role: 'user' | 'assistant'; content: string; created_at: string }
export interface SavedDocument { id: number; name: string; format: 'txt' | 'md' | 'csv' | 'json'; content: string; size_bytes: number; created_at: string }
export interface Note { id: number; title: string; body: string; due_at: string | null; completed: boolean; created_at: string; updated_at: string }
export interface Project { id: number; name: string; kind: 'personal' | 'empresa'; purpose: string; accounting_focus: string; created_at: string }
