import { useEffect, useState, type ChangeEvent } from 'react';
import { api } from './api';
import type { Project } from '../shared/types';

type Form={name:string;kind:'personal'|'empresa';purpose:string;accounting_focus:string};
const empty:Form={name:'',kind:'personal',purpose:'',accounting_focus:''};
function ProjectForm({initial=empty,save,label='Crear proyecto'}:{initial?:Form;save:(p:Form)=>Promise<void>;label?:string}){
  const [f,setF]=useState(initial),[busy,setBusy]=useState(false);const field=(k:keyof Form)=>(e:ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>setF({...f,[k]:e.target.value});
  return <form className="glass card" onSubmit={async e=>{e.preventDefault();setBusy(true);try{await save(f);}finally{setBusy(false);}}}>
    <h2>{label}</h2><div className="f"><label htmlFor="project-name">Nombre</label><input id="project-name" required maxLength={120} value={f.name} onChange={field('name')} placeholder={f.kind==='empresa'?'Mi empresa':'Mi proyecto personal'} /></div>
    <div className="f"><label htmlFor="project-kind">Tipo de espacio</label><select id="project-kind" value={f.kind} onChange={e=>setF({...f,kind:e.target.value as Form['kind']})}><option value="personal">Proyecto personal</option><option value="empresa">Empresa</option></select></div>
    <div className="f"><label htmlFor="project-purpose">¿Para qué quieres usar este proyecto?</label><textarea id="project-purpose" rows={4} required minLength={8} maxLength={2000} value={f.purpose} onChange={field('purpose')} placeholder="Ej.: organizar ingresos y gastos, registrar clientes, preparar reportes mensuales…" /></div>
    <div className="f"><label htmlFor="project-accounting">¿Qué debe tener en cuenta en lo contable?</label><textarea id="project-accounting" rows={3} maxLength={1000} value={f.accounting_focus} onChange={field('accounting_focus')} placeholder="Moneda, periodo, tipo de actividad u otras reglas que quieras que considere." /></div>
    <p className="lbl">El asistente usará estos datos como contexto. No reemplaza registros contables formales ni asesoría fiscal profesional.</p>
    <button className="btn pri" disabled={busy||!f.name.trim()||f.purpose.trim().length<8}>{busy?'Guardando…':label}</button>
  </form>;
}
export function ProjectOnboarding({onCreate}:{onCreate:(p:Project)=>void}){return <main className="app onboarding" style={{display:'grid',placeItems:'center',padding:20}}><div style={{width:'min(640px,100%)'}}><div className="brand" style={{marginBottom:18}}><b>M</b><span>MiCRM</span></div><ProjectForm save={async f=>onCreate(await api.projectSave(f))} label="Crear mi espacio" /></div></main>;}
export function ProjectsPage({say,onActivate}:{say:(m:string)=>void;onActivate:(id:number|null)=>void}){
  const [projects,setProjects]=useState<Project[]>([]);const [active,setActive]=useState<number|null>(null);const [adding,setAdding]=useState(false);const [editing,setEditing]=useState<Project|null>(null);
  const refresh=()=>Promise.all([api.projectsList(),api.activeProject()]).then(([p,a])=>{setProjects(p);setActive(a)}).catch(e=>say(e.message));useEffect(()=>{void refresh();},[]);
  const create=async(f:Form)=>{try{await api.projectSave(f);setAdding(false);await refresh();say('Proyecto creado');}catch(e:any){say(e.message);}};
  const update=async(f:Form)=>{if(!editing)return;try{await api.projectSave(f,editing.id);setEditing(null);await refresh();say('Proyecto actualizado');}catch(e:any){say(e.message);}};
  const remove=async(p:Project)=>{if(!window.confirm(`¿Eliminar el proyecto “${p.name}”? Solo se puede eliminar si no contiene registros.`))return;try{await api.projectRemove(p.id);await refresh();const next=await api.activeProject();onActivate(next);say('Proyecto eliminado');}catch(e:any){say(e.message);}};
  return <div className="grid2"><section className="glass card"><h2>Proyectos</h2><p className="lbl">Cambia el objetivo y contexto de trabajo del asistente. Los registros CRM existentes se conservan en el mismo dispositivo.</p><div className="list">{projects.map(p=><article className="li" key={p.id}><div className="grow"><b>{p.name}</b><span className="lbl">{p.kind==='empresa'?'Empresa':'Personal'} · {p.purpose}</span></div>{active===p.id?<span className="pill">Activo</span>:<button className="btn" onClick={async()=>{await api.projectActivate(p.id);onActivate(p.id);await refresh();}}>Usar</button>}<button className="btn" onClick={()=>{setAdding(false);setEditing(p)}}>Editar</button><button className="btn dng" onClick={()=>void remove(p)}>Eliminar</button></article>)}</div><button className="btn pri" style={{marginTop:14}} onClick={()=>{setEditing(null);setAdding(v=>!v)}}>{adding?'Cancelar':'Nuevo proyecto'}</button></section>{adding&&<ProjectForm save={create} key="new-project"/>}{editing&&<ProjectForm save={update} key={editing.id} label="Guardar cambios" initial={{name:editing.name,kind:editing.kind,purpose:editing.purpose,accounting_focus:editing.accounting_focus}} />}</div>;
}
