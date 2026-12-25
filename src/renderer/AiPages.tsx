import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type PublicAIConfig } from './api';
import { Send, Trash2, Mic, Volume2 } from 'lucide-react';
import type { ChatMsg, ProviderId } from '../shared/ai';

type Say = (m: string) => void;
const NAMES: Record<ProviderId, string> = { gemini: 'Google Gemini', nvidia: 'NVIDIA (API OpenAI-compatible)' };

export function AiSettings({ say }: { say: Say }) {
  const [cfg, setCfg] = useState<PublicAIConfig | null>(null);
  const [provider, setProvider] = useState<ProviderId>('gemini');
  const [model, setModel] = useState(''); const [baseUrl, setBaseUrl] = useState(''); const [key, setKey] = useState('');
  const [models, setModels] = useState<string[]>([]); const [busy, setBusy] = useState(''); const [res, setRes] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { api.aiConfig().then(c => { setCfg(c); setProvider(c.provider); setModel(c.model); setBaseUrl(c.baseUrl); }).catch(e => say(e.message)); }, [say]);
  const params = () => ({ provider, model, baseUrl: provider === 'nvidia' ? baseUrl : undefined, apiKey: key || undefined });
  const run = async (label: string, fn: () => Promise<void>) => { setBusy(label); setRes(null); try { await fn(); } catch (e: any) { setRes({ ok: false, text: e.message }); } setBusy(''); };
  if (!cfg) return <p className="sub">Cargando…</p>;
  const has = cfg.hasKey[provider];
  return <>
    <p className="lbl" style={{ margin: '0 0 12px', maxWidth: 640 }}>Conecta Gemini o NVIDIA con tu propia clave API. Tus preguntas van directo al proveedor y los cambios se hacen dentro de la app, solo si tú confirmas.</p>
    <div className="glass card" style={{ maxWidth: 640 }}>
      <div className="f"><label htmlFor="pv">Proveedor</label>
        <select id="pv" value={provider} onChange={e => { setProvider(e.target.value as ProviderId); setModels([]); setRes(null); setModel(''); setKey(''); }}>
          {(Object.keys(NAMES) as ProviderId[]).map(p => <option key={p} value={p}>{NAMES[p]}</option>)}</select></div>
      <div className="f"><label htmlFor="k">Clave API {has && <span className="pill">guardada ✓</span>}</label>
        <input id="k" type="password" autoComplete="off" placeholder={has ? 'Déjalo vacío para conservar la clave guardada' : provider === 'nvidia' ? 'nvapi-…' : 'Pega tu clave de Google AI Studio'} value={key} onChange={e => setKey(e.target.value)} />
        <div className="row" style={{ margin: '4px 0 0' }}>
          <button className="btn" onClick={() => api.openKeyPage(provider === 'gemini' ? 'gemini-key' : 'nvidia-key').catch(e => say(e.message))}>{provider === 'gemini' ? 'Crear clave en Google AI Studio' : 'Crear clave en build.nvidia.com'}</button>
          {has && <button className="btn dng" onClick={() => api.aiClearKey(provider).then(c => { setCfg(c); say('Clave eliminada'); })}>Quitar clave guardada</button>}
        </div></div>
      {provider === 'nvidia' && <div className="f"><label htmlFor="b">URL base (opcional)</label>
        <input id="b" placeholder="https://integrate.api.nvidia.com/v1" value={baseUrl} onChange={e => setBaseUrl(e.target.value)} />
        <span className="lbl">Déjalo vacío para usar NVIDIA. También sirve para un servidor compatible, por ejemplo Ollama: http://localhost:11434/v1</span></div>}
      <div className="f"><label htmlFor="m">Modelo</label>
        <div className="row" style={{ margin: 0 }}>
          {models.length ? <select id="m" value={model} onChange={e => setModel(e.target.value)}><option value="">Elige un modelo</option>{models.map(m => <option key={m}>{m}</option>)}</select>
            : <input id="m" placeholder="Escribe el modelo o pulsa “Cargar modelos”" value={model} onChange={e => setModel(e.target.value)} />}
          <button className="btn" disabled={!!busy} onClick={() => run('models', async () => { const l = await api.aiModels(params()); setModels(l); setRes({ ok: true, text: `${l.length} modelos disponibles` }); })}>{busy === 'models' ? 'Cargando…' : 'Cargar modelos'}</button>
        </div></div>
      <div className="row" style={{ marginBottom: 0 }}>
        <button className="btn pri" disabled={!!busy || !model} onClick={() => run('save', async () => { setCfg(await api.aiSave(params())); setKey(''); say('Configuración guardada'); setRes({ ok: true, text: 'Guardado' }); })}>Guardar</button>
        <button className="btn" disabled={!!busy || !model} onClick={() => run('test', async () => { const r = await api.aiTest(params()); setRes({ ok: true, text: `Conexión correcta. El modelo respondió: “${r}”` }); })}>{busy === 'test' ? 'Probando…' : 'Probar conexión'}</button>
      </div>
      {res && <div className={res.ok ? 'lbl' : 'err'} role={res.ok ? 'status' : 'alert'} style={{ marginTop: 12 }}>{res.text}</div>}
      <p className="lbl" style={{ marginTop: 14 }}>{api.mobile ? 'En el teléfono la clave se guarda solo en este dispositivo, sin cifrado adicional. Usa una clave con límites y no la compartas.'
        : cfg.canEncrypt ? 'La clave se guarda cifrada con la protección de Windows y nunca vuelve a mostrarse.' : 'Este equipo no permite cifrar la clave: no se podrá guardar.'}</p>
    </div></>;
}

export interface Turn { role: 'user' | 'assistant'; content: string; proposals?: { id: string; summary: string; state?: 'ok' | 'no' | string }[] }
type AppSection = 'panel' | 'clientes' | 'asistente' | 'documentos' | 'notas' | 'reportes' | 'config';
type SpeechRec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((event: any) => void) | null; onerror: ((event: any) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
function sectionCommand(text: string): AppSection | undefined {
  const t = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const open = /^(abre|abrir|ir a|ve a|muestra|ensena|entra a|llevame a|quiero ver)\s+/;
  const target = t.replace(open, '').replace(/^(la|el|seccion de|seccion)\s+/, '').replace(/[.!?]+$/, '').trim();
  const map: Record<string, AppSection> = { inicio:'panel', panel:'panel', clientes:'clientes', cliente:'clientes', asistente:'asistente', documentos:'documentos', documento:'documentos', notas:'notas', recordatorios:'notas', reportes:'reportes', ajustes:'config', configuracion:'config', configuraciones:'config' };
  return open.test(t) ? map[target] : undefined;
}
export function Assistant({ say, goSettings, go, turns, setTurns }: { say: Say; goSettings: () => void; go: (p: AppSection) => void; turns: Turn[]; setTurns: React.Dispatch<React.SetStateAction<Turn[]>> }) {
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false); const [voiceReady, setVoiceReady] = useState(false); const recognition = useRef<SpeechRec | null>(null);
  const [ready, setReady] = useState<boolean | null>(null); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { const w=window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }; setVoiceReady(!!(w.SpeechRecognition||w.webkitSpeechRecognition)); return () => { recognition.current?.stop(); window.speechSynthesis?.cancel(); }; }, []);
  useEffect(() => { api.aiConfig().then(c => setReady(c.hasKey[c.provider] && !!c.model)).catch(() => setReady(false)); }, []);
  useEffect(() => { if (turns.length === 0) api.aiHistory().then(h => setTurns(h.map(m => ({ role: m.role, content: m.content })))).catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const clearAll = async () => { if (!window.confirm('¿Borrar todo el historial del asistente?')) return; await api.aiClearHistory(); setTurns([]); say('Historial borrado'); };
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [turns, busy]);
  const send = useCallback(async (spokenText?: string, speakReply = false) => {
    const t = (spokenText ?? text).trim(); if (!t || busy) return;
    const target=sectionCommand(t);
    if(target){setTurns(a=>[...a,{role:'user',content:t},{role:'assistant',content:'Abriendo esa sección.'}]);setText('');if(speakReply){const u=new SpeechSynthesisUtterance('Abriendo esa sección.');u.lang='es-DO';window.speechSynthesis?.speak(u)}go(target);return;}
    const history: ChatMsg[] = turns.map(x => ({ role: x.role, content: x.content }));
    setTurns(a => [...a, { role: 'user', content: t }]); setText(''); setBusy(true);
    try { const r = await api.aiChat(t, history); setTurns(a => [...a, { role: 'assistant', content: r.reply, proposals: r.proposals }]); if(speakReply&&'speechSynthesis'in window){const u=new SpeechSynthesisUtterance(r.reply);u.lang='es-DO';window.speechSynthesis.cancel();window.speechSynthesis.speak(u);} }
    catch (e: any) { setTurns(a => [...a, { role: 'assistant', content: '⚠ ' + e.message }]); }
    setBusy(false);
  }, [text, busy, turns, setTurns, go]);
  const startVoice = () => {
    const w=window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor=w.SpeechRecognition||w.webkitSpeechRecognition;
    if(!Ctor){say('El reconocimiento de voz no está disponible en este navegador.');return;}
    const rec=new Ctor();recognition.current=rec;rec.lang='es-DO';rec.continuous=false;rec.interimResults=false;
    rec.onend=()=>{setListening(false);if(recognition.current===rec)recognition.current=null;};
    rec.onresult=(event:any)=>{const heard=String(event.results?.[0]?.[0]?.transcript??'').trim();setListening(false);recognition.current=null;if(heard)void send(heard,true);};
    rec.onerror=(event:any)=>{setListening(false);recognition.current=null;say(event.error==='not-allowed'?'Permite el uso del micrófono para hablar con MiCRM.':'No pude reconocer la voz. Inténtalo de nuevo.');};
    rec.start();setListening(true);
  };
  const decide = async (ti: number, id: string, yes: boolean) => {
    try { const msg = yes ? await api.aiConfirm(id) : (await api.aiReject(id), 'Cancelado'); say(msg);
      setTurns(a => a.map((x, i) => i !== ti ? x : { ...x, proposals: x.proposals?.map(p => p.id === id ? { ...p, state: yes ? 'ok' : 'no' } : p) })); }
    catch (e: any) { say(e.message); }
  };
  if (ready === false) return <><div className="empty">Primero conecta Gemini o NVIDIA.<p><button className="btn pri" onClick={goSettings}>Configurar conexión con IA</button></p></div></>;
  return <div className="chat">
    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}><span className="lbl">Pregunta por tus clientes o pídele que cree y actualice fichas. Los cambios te piden confirmación.</span>
      {turns.length > 0 && <button className="btn ghost" onClick={clearAll}><Trash2 size={15} />Borrar historial</button>}</div>
    <div className="msgs" aria-live="polite">
      {turns.length === 0 && <div className="empty">Prueba: “¿Qué seguimientos tengo pendientes?” o “Crea el cliente Luis Pérez, potencial, teléfono 809-555-0101”.</div>}
      {turns.map((m, i) => <div key={i} className={'msg ' + m.role}><div className="bubble">{m.content}
        {m.proposals?.map(p => <div key={p.id} className="prop"><span>{p.summary}</span>
          {p.state === 'ok' ? <span className="pill">hecho ✓</span> : p.state === 'no' ? <span className="pill">cancelado</span> :
            <span><button className="btn pri" onClick={() => decide(i, p.id, true)}>Confirmar</button> <button className="btn" onClick={() => decide(i, p.id, false)}>Cancelar</button></span>}</div>)}
      </div></div>)}
      {busy && <div className="msg assistant"><div className="bubble">Pensando…</div></div>}
      <div ref={end} />
    </div>
    <div className="row" style={{ marginBottom: 0 }}>
      <input aria-label="Mensaje" placeholder="Escribe tu mensaje" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && void send()} />
      <button className="btn" aria-label={listening?'Detener micrófono':'Hablar con MiCRM'} title={voiceReady?'Habla en español; la respuesta se leerá en voz alta':'Reconocimiento de voz no disponible en este navegador'} disabled={!voiceReady||busy} onClick={()=>listening?recognition.current?.stop():startVoice()}><Mic size={16} />{listening?'Escuchando…':'Hablar'}</button>
      <button className="btn pri" disabled={busy || !text.trim()} onClick={()=>void send()}><Send size={16} />Enviar</button>
    </div></div>;
}
