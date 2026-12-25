import fs from 'node:fs';
import path from 'node:path';
import type { SecretBox } from './aiconfig';

interface StoredTelegram { token: string; chatId: string }
export interface TelegramStatus { configured: boolean; chatId: string; canEncrypt: boolean }

export class TelegramStore {
  constructor(private root: string, private box: SecretBox) {}
  private file() { return path.join(this.root, 'Config', 'telegram.json'); }
  private read(): StoredTelegram {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file(), 'utf8'));
      return { token: raw.token ? this.box.decrypt(Buffer.from(raw.token, 'base64')) : '', chatId: String(raw.chatId ?? '') };
    } catch { return { token: '', chatId: '' }; }
  }
  status(): TelegramStatus {
    const s = this.read();
    return { configured: !!s.token, chatId: s.chatId, canEncrypt: this.box.available() };
  }
  save(token: string, chatId: string): TelegramStatus {
    const t = token.trim(), c = chatId.trim();
    if (!t || t.length > 256 || !/^\d{1,24}(?::\d{1,24})?$/.test(c)) throw new Error('Revisa el token y el ID del chat de Telegram');
    if (!this.box.available()) throw new Error('Windows no permite cifrar el token; no se guardó.');
    fs.mkdirSync(path.dirname(this.file()), { recursive: true });
    fs.writeFileSync(this.file(), JSON.stringify({ token: this.box.encrypt(t).toString('base64'), chatId: c }, null, 2));
    return this.status();
  }
  async send(message: string): Promise<string> {
    const s = this.read();
    if (!s.token || !s.chatId) throw new Error('Configura el token y el ID del chat de Telegram primero');
    const res = await fetch(`https://api.telegram.org/bot${s.token}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: s.chatId, text: message.slice(0, 3900), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(15_000)
    });
    const data = await res.json().catch(() => ({})) as any;
    if (!res.ok || !data.ok) throw new Error(`Telegram respondió ${res.status}: ${String(data.description ?? 'No se pudo enviar el mensaje').slice(0, 200)}`);
    return `Mensaje enviado a ${data.result?.chat?.first_name ?? 'Telegram'}`;
  }
  clear(): void { try { fs.unlinkSync(this.file()); } catch { /* ya no existía */ } }
}
