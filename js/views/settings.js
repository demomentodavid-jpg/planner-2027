import {app,on,mutate,commit,render,sheet,closeSheet,ask,toast,err,applyTheme,$} from '../app.js';
import {blank,pack,unpack} from '../state.js';import {read,write,save} from '../store.js';import * as L from '../logic.js';
import {esc,today,fmtS,eur} from '../util.js';
export async function settings(){
  const S=app.S,prev=await read('before-import').catch(()=>null);
  sheet('Ajustes',`<div class="g" style="gap:18px"><form class="g" data-f="name"><label class="f">Tu nombre<input name="name" maxlength="30" value="${esc(S.name)}" autocomplete="given-name"></label><button class="btn">Guardar nombre</button></form>
   <section class="g"><h3>Copia de seguridad</h3><p class="mut sm">Tus datos están solo en este dispositivo. Si borras la app, se borran. ${S.lastBackup?`Última copia: ${fmtS(S.lastBackup)}.`:'Aún no hay ninguna copia.'}</p><button class="btn pri" data-a="backup">Guardar copia</button>
    <label class="btn" style="cursor:pointer">Importar datos o restaurar copia<input type="file" accept=".json,.txt,application/json,text/plain" data-c="import" style="position:absolute;opacity:0;width:1px;height:1px"></label>${err}${prev?'<button class="btn" data-a="undoImport">Volver a los datos de antes de importar</button>':''}</section>
   <button class="btn danger" data-a="wipe">Borrar todos los datos</button></div>`);
}
on('f',{name(f){const n=new FormData(f).get('name').trim();closeSheet();mutate(['name'],S=>S.name=n)}});
export async function exportCopy(){
  const S=app.S,n=`planner-2027-${today()}`,d=pack({...S,lastBackup:today()}),ok=()=>{S.lastBackup=today();commit();closeSheet();render();toast('Copia guardada')};
  for(const[x,t]of[['json','application/json'],['txt','text/plain']]){const f=new File([d],`${n}.${x}`,{type:t});
    if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return ok()}catch(e){if(e.name==='AbortError')return}}}
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob([d],{type:'application/json'}));a.href=u;a.download=n+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);ok();
}
let inc;
on('c',{async import(el){const f=el.files[0];if(!f)return;const e=$('#sheet .err');e.textContent='';
  try{if(f.size>2e7)throw new Error('El archivo es demasiado grande.');inc=unpack(await f.text())}catch(x){e.textContent=x.message+' No se ha cambiado nada.';el.value='';return}
  const M=inc.money;sheet('Revisa el archivo',`<div class="g"><p class="mut sm">Contiene:</p><div class="card" style="background:var(--bg)">${[['Eventos',inc.events.length],['Asignaturas',inc.subjects.length],['Pomodoros',inc.log.length],['Entrenos',inc.gym.workouts.length],['Pesos',Object.keys(inc.gym.weights).length],['Movimientos',M.tx.length],['Hábitos',inc.habits.length],...M.accs.map(a=>[a.name,eur(L.balance(M,a))])].map(([k,v])=>`<p class="row" style="min-height:32px"><span class="mut">${esc(k)}</span><b class="num">${v}</b></p>`).join('')}</div><p class="sm">Sustituirá todo lo que hay ahora en la app.</p><div class="g2"><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="doImport">Importar</button></div></div>`)}});
async function swap(n,msg){app.S=n;L.applyAuto(n.money,today());n.updated=Date.now();await save(n);applyTheme();closeSheet();render();toast(msg)}
on('a',{async doImport(){const n=inc,old=app.S;if(!n)return;try{await write('before-import',structuredClone(old));inc=null;await swap(n,'Datos importados')}catch{app.S=old;render();toast('No se han podido guardar los datos. No se ha cambiado nada.')}},
  async undoImport(){const p=await read('before-import');if(!p)return;ask('¿Volver a los datos anteriores?','Se sustituirán los datos actuales por los que había antes de importar.','Volver',async()=>{const c=structuredClone(app.S);await write('before-import',c);await swap(p,'Datos anteriores recuperados')})},
  wipe:()=>ask('¿Borrar todos los datos?','Se borra todo lo guardado en este dispositivo y no se puede deshacer. Haz antes una copia si quieres conservarlo.','Borrar todo',async()=>{await write('before-import',null);await swap(blank(),'Datos borrados')})});
