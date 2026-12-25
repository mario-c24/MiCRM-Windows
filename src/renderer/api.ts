import type { Client, StorageInfo, Stats, Interaction, ChatRow, Note, SavedDocument, Project } from '../shared/types';
import type { ChatMsg, ProviderId } from '../shared/ai';
import { localApi } from './localApi';

export interface PublicAIConfig { provider: ProviderId; model: string; baseUrl: string; hasKey: Record<ProviderId, boolean>; canEncrypt: boolean }
export interface ChatReply { reply: string; proposals: { id: string; summary: string }[] }
export interface AiParams { provider: ProviderId; model: string; baseUrl?: string; apiKey?: string }
export interface TelegramStatus { configured: boolean; chatId: string; canEncrypt: boolean }
export interface Api {
  mobile: boolean;
  listClients(f?: { search?: string; status?: string }): Promise<Client[]>;
  createClient(d: unknown): Promise<Client>;
  updateClient(id: number, d: unknown): Promise<Client>;
  removeClient(id: number): Promise<{ cancelled: boolean }>;
  stats(): Promise<Stats>;
  peers(id: number): Promise<Client[]>;
  interactions(clientId: number): Promise<Interaction[]>; addInteraction(clientId: number, d: unknown): Promise<Interaction>; removeInteraction(id: number): Promise<boolean>;
  aiHistory(): Promise<ChatRow[]>; aiClearHistory(): Promise<boolean>;
  storage(): Promise<StorageInfo>; openFolder(): Promise<boolean>;
  createBackup(): Promise<{ createdAt: string }>; listBackups(): Promise<{ name: string; ok: boolean; errors: string[] }[]>; restoreBackup(n: string): Promise<{ cancelled: boolean }>;
  aiConfig(): Promise<PublicAIConfig>; aiSave(p: AiParams): Promise<PublicAIConfig>; aiClearKey(p: ProviderId): Promise<PublicAIConfig>;
  aiModels(p: Omit<AiParams, 'model'>): Promise<string[]>; aiTest(p: AiParams): Promise<string>;
  aiChat(text: string, history: ChatMsg[], context?: string, images?: { mimeType: string; data: string }[]): Promise<ChatReply>; aiConfirm(id: string): Promise<string>; aiReject(id: string): Promise<boolean>;
  aiTranscribe(audioBase64: string, mimeType: string): Promise<string>;
  openKeyPage(t: 'gemini-key' | 'nvidia-key'): Promise<boolean>;
  docsList(): Promise<SavedDocument[]>; docsAdd(d: { name: string; format: 'txt' | 'md' | 'csv' | 'json'; content: string }): Promise<SavedDocument>;
  docsRemove(id: number): Promise<boolean>; docsAsk(id: number, question: string): Promise<string>;
  projectsList(): Promise<Project[]>; activeProject(): Promise<number | null>; projectSave(d: Omit<Project,'id'|'created_at'>, id?:number): Promise<Project>; projectActivate(id:number):Promise<boolean>; projectRemove(id:number):Promise<boolean>;
  notesList(): Promise<Note[]>; noteSave(d: { title: string; body: string; due_at: string | null }, id?: number): Promise<Note>;
  noteSetDone(id: number, done: boolean): Promise<boolean>; noteRemove(id: number): Promise<boolean>;
  telegramStatus(): Promise<TelegramStatus>; telegramSave(token: string, chatId: string): Promise<TelegramStatus>;
  telegramSend(message: string): Promise<string>; telegramClear(): Promise<boolean>;
}

declare global { interface Window { micrm?: { invoke: (c: string, p?: unknown) => Promise<{ ok: boolean; data?: any; error?: string }> } } }
async function call<T>(ch: string, p?: unknown): Promise<T> {
  const r = await window.micrm!.invoke(ch, p);
  if (!r.ok) throw new Error(r.error ?? 'Error desconocido');
  return r.data as T;
}
const ipcApi: Api = {
  mobile: false,
  listClients: f => call('clients:list', f ?? {}), createClient: d => call('clients:create', d), updateClient: (id, data) => call('clients:update', { id, data }),
  removeClient: id => call('clients:remove', { id }), stats: () => call('dashboard:stats'), peers: id => call('clients:peers', { id }),
  interactions: clientId => call('interactions:list', { clientId }), addInteraction: (clientId, data) => call('interactions:add', { clientId, data }), removeInteraction: id => call('interactions:remove', { id }),
  aiHistory: () => call('ai:history'), aiClearHistory: () => call('ai:clearHistory'), storage: () => call('storage:info'), openFolder: () => call('storage:openFolder'),
  createBackup: () => call('backup:create'), listBackups: () => call('backup:list'), restoreBackup: name => call('backup:restore', { name }),
  aiConfig: () => call('ai:getConfig'), aiSave: p => call('ai:saveConfig', p), aiClearKey: provider => call('ai:clearKey', { provider }),
  aiModels: p => call('ai:listModels', p), aiTest: p => call('ai:test', p), aiChat: (text, history, context, images) => call('ai:chat', { text, history, context, images }),
  aiConfirm: id => call('ai:confirm', { id }), aiReject: id => call('ai:reject', { id }), openKeyPage: target => call('app:openExternal', { target }),
  aiTranscribe: (audioBase64, mimeType) => call('voice:transcribe', { audioBase64, mimeType }),
  docsList: () => call('documents:list'), docsAdd: d => call('documents:add', d), docsRemove: id => call('documents:remove', { id }), docsAsk: (id, question) => call('documents:ask', { id, question }),
  projectsList:()=>call('projects:list'), activeProject:()=>call('projects:active'), projectSave:(d,id)=>call('projects:save',{...d,id}), projectActivate:id=>call('projects:activate',{id}), projectRemove:id=>call('projects:remove',{id}),
  notesList: () => call('notes:list'), noteSave: (d, id) => call('notes:save', { ...d, id }), noteSetDone: (id, done) => call('notes:done', { id, done }), noteRemove: id => call('notes:remove', { id }),
  telegramStatus: () => call('telegram:status'), telegramSave: (token, chatId) => call('telegram:save', { token, chatId }), telegramSend: message => call('telegram:send', { message }), telegramClear: () => call('telegram:clear')
};
/** En la PC (Electron) usa el proceso principal; en el teléfono (APK) usa almacenamiento local. */
export const api: Api = typeof window !== 'undefined' && window.micrm ? ipcApi : localApi;
