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
    <p className="lbl" style={{ margin: '0 0 12px', maxWidth: 640 }}>Conecta Gemini o NVIDIA con tu propia clave API. Al usar IA se envía al proveedor configurado la pregunta y los datos de MiCRM que necesite responder. La voz graba hasta 20 segundos, envía el audio a Gemini para transcribirlo y luego envía el texto al proveedor configurado. Revisa sus condiciones y no envíes datos personales sin la autorización o base legal que corresponda. Los cambios propuestos se aplican solo si tú los confirmas.</p>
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
function sectionCommand(text: string): AppSection | undefined {
  const t = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const open = /^(abre|abrir|ir a|ve a|muestra|ensena|entra a|llevame a|quiero ver)\s+/;
  const target = t.replace(open, '').replace(/^(la|el|seccion de|seccion)\s+/, '').replace(/[.!?]+$/, '').trim();
  const map: Record<string, AppSection> = { inicio:'panel', panel:'panel', clientes:'clientes', cliente:'clientes', asistente:'asistente', documentos:'documentos', documento:'documentos', notas:'notas', recordatorios:'notas', reportes:'reportes', ajustes:'config', configuracion:'config', configuraciones:'config' };
  return open.test(t) ? map[target] : undefined;
}
export function Assistant({ say, goSettings, go, turns, setTurns }: { say: Say; goSettings: () => void; go: (p: AppSection) => void; turns: Turn[]; setTurns: React.Dispatch<React.SetStateAction<Turn[]>> }) {
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const [docContext,setDocContext]=useState(''); const [images,setImages]=useState<{mimeType:string;data:string;url:string;name:string}[]>([]);
  const [listening, setListening] = useState(false); const [transcribing, setTranscribing] = useState(false); const [voiceReady, setVoiceReady] = useState(false); const recorder = useRef<MediaRecorder | null>(null); const micStream = useRef<MediaStream | null>(null); const recordTimer = useRef<number | undefined>(undefined); const voiceConsent = useRef(false); const aiUseConsent = useRef(false);
  const [ready, setReady] = useState<boolean | null>(null); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { setVoiceReady(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'); return () => { if(recordTimer.current)window.clearTimeout(recordTimer.current); try{recorder.current?.stop()}catch{} micStream.current?.getTracks().forEach(t=>t.stop()); window.speechSynthesis?.cancel(); }; }, []);
  useEffect(() => { api.aiConfig().then(c => setReady(c.hasKey[c.provider] && !!c.model)).catch(() => setReady(false)); }, []);
  useEffect(() => { if (turns.length === 0) api.aiHistory().then(h => setTurns(h.map(m => ({ role: m.role, content: m.content })))).catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const clearAll = async () => { if (!window.confirm('¿Borrar todo el historial del asistente?')) return; await api.aiClearHistory(); setTurns([]); say('Historial borrado'); };
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [turns, busy]);
  const send = useCallback(async (spokenText?: string, speakReply = false) => {
    const raw = (spokenText ?? text).trim(); const t=[raw,docContext].filter(Boolean).join('\n\n'); const imageParts=images.map(({mimeType,data})=>({mimeType,data})); if ((!raw && !docContext && !imageParts.length) || busy) return;
    const target=sectionCommand(t);
    if(target){setTurns(a=>[...a,{role:'user',content:t},{role:'assistant',content:'Abriendo esa sección.'}]);setText('');if(speakReply){const u=new SpeechSynthesisUtterance('Abriendo esa sección.');u.lang='es-DO';window.speechSynthesis?.speak(u)}go(target);return;}
    if(!aiUseConsent.current){if(!window.confirm('MiCRM enviará tu mensaje, los documentos y fotos adjuntos, y el contexto necesario de clientes o seguimientos al proveedor de IA configurado. Revisa sus condiciones y asegúrate de tener autorización para compartir datos de terceros. ¿Enviar?'))return;aiUseConsent.current=true;}
    const history: ChatMsg[] = turns.map(x => ({ role: x.role, content: x.content }));
    setTurns(a => [...a, { role: 'user', content: `${raw||'Revisa los adjuntos.'}${docContext?' (incluye documentos adjuntos)':''}${imageParts.length?` (${imageParts.length} foto(s) adjunta(s))`:''}` }]); setText(''); setDocContext(''); images.forEach(im=>URL.revokeObjectURL(im.url));setImages([]); setBusy(true);
    try { const r = await api.aiChat(t || 'Analiza las imágenes adjuntas y responde en español.', history, undefined, imageParts); setTurns(a => [...a, { role: 'assistant', content: r.reply, proposals: r.proposals }]); if(speakReply&&'speechSynthesis'in window){const u=new SpeechSynthesisUtterance(r.reply);u.lang='es-DO';window.speechSynthesis.cancel();window.speechSynthesis.speak(u);} }
    catch (e: any) { setTurns(a => [...a, { role: 'assistant', content: '⚠ ' + e.message }]); }
    setBusy(false);
  }, [text, docContext, images, busy, turns, setTurns, go]);
  const addFiles=async(files:FileList|null)=>{if(!files)return;let docs=docContext;const pics=[...images];for(const file of Array.from(files)){if(file.type.startsWith('image/')){if(pics.length>=3){say('Adjunta hasta tres fotos por mensaje.');continue;}if(file.size>12_000_000){say(`${file.name}: la foto supera 12 MB.`);continue;}try{const bitmap=await createImageBitmap(file);const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);const blob=await new Promise<Blob>(resolve=>canvas.toBlob(b=>resolve(b!), 'image/jpeg',.78));const raw=new Uint8Array(await blob.arrayBuffer());let bin='';for(let i=0;i<raw.length;i+=0x8000)bin+=String.fromCharCode(...raw.subarray(i,i+0x8000));const data=btoa(bin);if(data.length>2_950_000){say(`${file.name}: la foto sigue siendo demasiado grande.`);continue;}pics.push({mimeType:'image/jpeg',data,url:URL.createObjectURL(blob),name:file.name});}catch{say(`No se pudo preparar ${file.name}.`);}continue;}
      const ext=file.name.split('.').pop()?.toLowerCase();if(!['txt','md','csv','json'].includes(ext??'')){say(`${file.name}: formato no admitido en el chat. Usa TXT, MD, CSV o JSON.`);continue;}if(file.size>200_000){say(`${file.name}: supera el máximo de 200 KB.`);continue;}docs+=`${docs?'\n\n':''}<ADJUNTO nombre="${file.name.replace(/["<>]/g,'')}">\n${await file.text()}\n</ADJUNTO>`;}
    setDocContext(docs);setImages(pics);};
  const startVoice = async () => {
    if(!voiceReady){say('Este dispositivo no ofrece captura de audio compatible.');return;}
    const config=await api.aiConfig();
    if(config.provider!=='gemini'||!config.hasKey.gemini||!config.model){say('La voz requiere una clave y un modelo Gemini configurados en Ajustes > Inteligencia artificial.');return;}
    if(!voiceConsent.current){if(!window.confirm('MiCRM grabará hasta 20 segundos y enviará ese audio a Gemini para transcribirlo. Después enviará la transcripción a tu proveedor de IA para responder. No grabes a otras personas sin su autorización. ¿Continuar?'))return;voiceConsent.current=true;aiUseConsent.current=true;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});micStream.current=stream;
      const choices=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'];const chosen=choices.find(m=>MediaRecorder.isTypeSupported(m));
      const rec=chosen?new MediaRecorder(stream,{mimeType:chosen}):new MediaRecorder(stream);recorder.current=rec;const chunks:BlobPart[]=[];
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      rec.onerror=()=>say('Falló la captura de audio. Comprueba el micrófono y vuelve a intentarlo.');
      rec.onstop=async()=>{
        setListening(false);if(recordTimer.current)window.clearTimeout(recordTimer.current);recordTimer.current=undefined;stream.getTracks().forEach(t=>t.stop());micStream.current=null;recorder.current=null;
        const blob=new Blob(chunks,{type:rec.mimeType||chosen||'audio/webm'});if(blob.size<1000){say('No se grabó voz. Pulsa el micrófono y habla antes de detenerlo.');return;}
        setTranscribing(true);try{const raw=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<raw.length;i+=0x8000)binary+=String.fromCharCode(...raw.subarray(i,i+0x8000));const base64=btoa(binary);const mime=(blob.type.split(';')[0]||'audio/webm') as 'audio/webm'|'audio/mp4'|'audio/ogg'|'audio/wav';const transcript=await api.aiTranscribe(base64,mime);setText(transcript);setTranscribing(false);void send(transcript,true);}
        catch(e:any){setTranscribing(false);say(e.message??'No se pudo transcribir el audio.');}
      };
      rec.start(250);setListening(true);recordTimer.current=window.setTimeout(()=>{if(rec.state==='recording')rec.stop()},20_000);
    }catch(e:any){micStream.current?.getTracks().forEach(t=>t.stop());micStream.current=null;const msgs:Record<string,string>={NotAllowedError:'Windows o MiCRM bloqueó el micrófono. Revisa Privacidad y seguridad > Micrófono y permite acceso a aplicaciones de escritorio.',NotFoundError:'Windows no encontró un micrófono. Conecta o habilita uno.',NotReadableError:'No se pudo leer el micrófono. Cierra otras apps que lo estén usando y vuelve a probar.',SecurityError:'Windows bloqueó el acceso al micrófono. Revisa los permisos de privacidad.'};say(msgs[e?.name]??`No se pudo iniciar la grabación: ${e?.message??'revisa el micrófono'}`);}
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
    {(docContext||images.length>0)&&<div className="row" style={{alignItems:'center',flexWrap:'wrap',marginBottom:6}}>{docContext&&<span className="pill">Documento adjunto · {Math.round(docContext.length/1000)} KB</span>}{images.map((im,i)=><span className="pill" key={i}><img src={im.url} alt="" style={{width:28,height:28,objectFit:'cover',verticalAlign:'middle',borderRadius:5}}/> {im.name}<button className="btn ghost" aria-label={`Quitar ${im.name}`} onClick={()=>{URL.revokeObjectURL(im.url);setImages(v=>v.filter((_,j)=>j!==i));}}>×</button></span>)}</div>}
    <div className="row" style={{ marginBottom: 0 }}>
      <input aria-label="Mensaje" placeholder="Escribe tu mensaje" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && void send()} />
      <label className="btn" title="Adjuntar documento o foto">Adjuntar<input type="file" multiple accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json,image/*" style={{display:'none'}} onChange={e=>{void addFiles(e.target.files);e.currentTarget.value='';}} /></label>
      <label className="btn" title="Tomar foto con la cámara">Tomar foto<input type="file" accept="image/*" capture="environment" style={{display:'none'}} onChange={e=>{void addFiles(e.target.files);e.currentTarget.value='';}} /></label>
      <button className="btn" aria-label={listening?'Detener y enviar grabación':'Hablar con MiCRM'} title={voiceReady?'Graba hasta 20 segundos; se envían a Gemini para transcripción':'La captura de audio no está disponible en este dispositivo'} disabled={!voiceReady||busy||transcribing} onClick={()=>listening?recorder.current?.stop():void startVoice()}><Mic size={16} />{listening?'Detener y enviar':transcribing?'Transcribiendo…':'Hablar'}</button>
      <button className="btn pri" disabled={busy || (!text.trim()&&!docContext&&!images.length)} onClick={()=>void send()}><Send size={16} />Enviar</button>
    </div></div>;
}
