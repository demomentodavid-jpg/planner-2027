import {save} from './store.js';
import {esc,today} from './util.js';
export const app={S:null,view:'today',cur:today(),cm:'month',st:'subj',gt:'train',mt:'tx',gm:today().slice(0,7),mm:today().slice(0,7),day:today()};
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

const P={
 home:'<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',book:'<path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
 gym:'<path d="M7 7v10M4 9.5v5M17 7v10M20 9.5v5M7 12h10"/>',wallet:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h1.5"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
 moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 gear:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',reset:'<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5"/>',skip:'<path d="M5 5l10 7-10 7zM19 5v14"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',star:'<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z"/>'};
export const ic=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;

/* Acciones: los botones llevan data-a, los campos data-c (cambio) o data-i (al escribir) y los formularios data-f. */
const H={a:{},c:{},i:{},f:{}};
export const on=(kind,o)=>Object.assign(H[kind],o);
const wire=(ev,kind,attr)=>document.addEventListener(ev,e=>{const el=e.target.closest?.(`[data-${attr}]`);if(!el)return;const h=H[kind][el.dataset[attr]];if(h){if(kind==='f')e.preventDefault();h(el,el.dataset,e)}});
wire('click','a','a');wire('change','c','c');wire('input','i','i');wire('submit','f','f');

let failed=false;
export function commit(){
  app.S.updated=Date.now();
  save(app.S).then(()=>{failed=false},()=>{if(!failed)toast('No se ha podido guardar. Haz una copia desde Ajustes.');failed=true});
}
let undoFn=null;
// Cambia datos, guarda y repinta. Con mensaje, permite deshacer las partes indicadas en «keys».
export function mutate(keys,fn,msg){
  const S=app.S,snap=keys.map(k=>[k,JSON.stringify(S[k])]);
  fn(S);commit();render();
  if(msg)toast(msg,()=>{snap.forEach(([k,v])=>app.S[k]=JSON.parse(v));commit();render()});else if(undoFn)hideToast();
}
const views={};export const view=(k,fn,after)=>views[k]={fn,after};
export function render(){
  const v=views[app.view];$('#view').innerHTML=v.fn();v.after?.();
  $('#nav').innerHTML=[['today','Hoy','home'],['cal','Calendario','cal'],0,['study','Estudio','book'],['gym','Gym','gym'],['money','Dinero','wallet']]
    .map(n=>n?`<button data-a="go" data-v="${n[0]}"${app.view===n[0]?' aria-current="page"':''}>${ic(n[2])}${n[1]}</button>`:`<button class="add" data-a="add" aria-label="Añadir">${ic('plus')}</button>`).join('');
}
export function go(v,o={}){Object.assign(app,o);app.view=v;render();scrollTo(0,0)}
let tt;
export function toast(msg,undo){const t=$('#toast');$('span',t).textContent=msg;undoFn=undo||null;$('button',t).hidden=!undo;t.classList.add('on');clearTimeout(tt);tt=setTimeout(hideToast,undo?6000:3200)}
export function hideToast(){undoFn=null;$('#toast').classList.remove('on')}
on('a',{undo(){const f=undoFn;hideToast();f?.()},go(el,d){if(d.v==='cal')app.cur=today();go(d.v,d.t?{[d.k]:d.t}:{})},close:closeSheet,
  tab(el,d){app[d.k]=d.t;if(d.t==='year'&&app.cur<'2027')app.cur='2027-01-01';render();scrollTo(0,0)},theme(el,d){app.S.theme=d.t;applyTheme();commit();render()}});

export function sheet(title,html){const d=$('#sheet');d.innerHTML=`<div class="row" style="margin-bottom:14px"><h2 id="sheet-t" tabindex="-1" autofocus>${esc(title)}</h2><button class="ib q" data-a="close" aria-label="Cerrar">${ic('x')}</button></div>${html}`;if(!d.open)d.showModal();d.scrollTop=0}
export function closeSheet(){const d=$('#sheet');if(d.open)d.close()}
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'){const r=e.target.getBoundingClientRect();if(e.clientY<r.top)closeSheet()}});
export const formErr=(f,m)=>{$('.err',f).textContent=m;$('.err',f).scrollIntoView({block:'nearest'})};
export const err='<p class="err" role="alert"></p>';
export function ask(title,text,label,fn){sheet(title,`<div class="g"><p class="mut">${esc(text)}</p><div class="g2"><button class="btn" data-a="close">Cancelar</button><button class="btn danger" data-a="confirm">${esc(label)}</button></div></div>`);confirmFn=fn}
let confirmFn;on('a',{confirm(){const f=confirmFn;closeSheet();f?.()}});
export function applyTheme(){const t=app.S?.theme||'dark';document.documentElement.dataset.theme=t;$('meta[name=theme-color]').content=t==='light'?'#173a2b':'#0e0e0c'}

/* Piezas comunes */
export const seg=(k,l)=>`<div class="seg" role="group">${l.map(([t,n])=>`<button data-a="tab" data-k="${k}" data-t="${t}" aria-pressed="${app[k]===t}">${n}</button>`).join('')}</div>`;
export const head=(t,right='')=>`<header class="top"><h1>${t}</h1>${right}</header>`;
export const check=(a,id,on,label,x='')=>`<button class="ck" data-a="${a}" data-id="${esc(id)}" ${x} aria-pressed="${!!on}" aria-label="${esc(label)}"><i>${ic('check')}</i></button>`;
export const opts=(l,v)=>l.map(([k,n])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(n)}</option>`).join('');
export const bar=(p,c)=>`<span class="bar" style="--c:${c||'var(--ink)'}"><i style="width:${Math.max(0,Math.min(100,Math.round(p*100)))}%"></i></span>`;
export const dayPick=days=>`<div class="dd">${'LMXJVSD'.split('').map((l,i)=>`<label><input type="checkbox" name="days" value="${i}"${days.includes(i)?' checked':''} aria-label="${['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'][i]}"><span>${l}</span></label>`).join('')}</div>`;
export const pickedDays=f=>new FormData(f).getAll('days').map(Number);
export const saveRow=del=>`${err}<div class="${del?'g2':''}">${del?`<button type="button" class="btn danger" data-a="${del[0]}" data-id="${esc(del[1])}">Eliminar</button>`:''}<button class="btn pri full">Guardar</button></div>`;
