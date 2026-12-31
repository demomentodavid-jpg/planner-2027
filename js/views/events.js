// Piezas de agenda compartidas: filas y formulario de eventos y tareas.
import {app,on,mutate,sheet,closeSheet,ic,check,opts,saveRow,formErr,ask,$} from '../app.js';
import {TYPES,event,weekly} from '../logic.js';
import {esc,today,tm,ts,uid,addD,fmtS,nowMin} from '../util.js';
export const sub=id=>app.S.subjects.find(s=>s.id===id);
export const color=e=>e.type==='gym'?'var(--gym)':e.type==='work'?'var(--work)':sub(e.subj)?.color||(e.type==='other'||e.type==='buffer'?'var(--mut)':'var(--study)');
export const title=e=>e.title||(sub(e.subj)?(e.type==='exam'?'Examen · ':e.type==='review'?'Repaso · ':e.type==='class'?'Clase · ':'')+sub(e.subj).name:TYPES[e.type]);
export const end=e=>ts(tm(e.start)+e.dur);
const state=e=>{if(e.done)return'Hecho';const t=today(),n=nowMin();if(e.date===t&&tm(e.start)<=n&&n<tm(e.start)+e.dur)return'Ahora';return''};
export const row=(e,date=false)=>`<div class="ev${e.done?' done':''}" style="--c:${color(e)}"><span class="t">${e.start}</span><i></i>
 <button class="b" data-a="editEvent" data-id="${esc(e.id)}"><h3>${esc(title(e))}</h3><span class="mut sm">${[date?fmtS(e.date):'',state(e),'hasta las '+end(e),esc(e.place)].filter(Boolean).join(' · ')}</span></button>
 ${e.type==='exam'?'<span></span>':check('doneEvent',e.id,e.done,'Hecho: '+title(e))}</div>`;
export const task=(t,s)=>`<div class="ti${t.done?' done':''}">${check('doneTask',t.id,t.done,'Hecha: '+t.text)}<span>${esc(t.text)}${s&&sub(t.subj)?`<br><small class="mut xs">${esc(sub(t.subj).name)}</small>`:''}</span><button class="ib q" data-a="delTask" data-id="${esc(t.id)}" aria-label="Borrar tarea: ${esc(t.text)}">${ic('x')}</button></div>`;
const find=id=>app.S.events.find(e=>e.id===id);

export function eventForm(e,pre={}){
  const S=app.S,isNew=!e;
  const x=e||event({type:'other',subj:'',date:today(),...pre,...(pre.type==='exam'?{dur:120,subj:pre.subj||S.subjects[0]?.id||''}:{})});
  const types=Object.entries(TYPES).filter(([k])=>k!=='buffer'||x.type==='buffer');
  sheet(isNew?(x.type==='exam'?'Nuevo examen':'Nuevo evento'):'Editar',`<form class="g" data-f="event" data-id="${isNew?'':esc(x.id)}">
   <div class="g2"><label class="f">Tipo<select name="type">${opts(types,x.type)}</select></label>
   <label class="f">Asignatura<select name="subj">${opts([['','Ninguna'],...S.subjects.map(s=>[s.id,s.name])],x.subj)}</select></label></div>
   <label class="f">Título (opcional)<input name="title" value="${esc(x.title)}" maxlength="80" autocomplete="off"></label>
   <div class="g2"><label class="f">Fecha<input type="date" name="date" value="${x.date}" required></label><label class="f">Hora<input type="time" name="start" value="${x.start}" required></label></div>
   <div class="g2"><label class="f">Duración (min)<input name="dur" inputmode="numeric" value="${x.dur}" required></label><label class="f">Lugar<input name="place" value="${esc(x.place)}" maxlength="80"></label></div>
   ${isNew?'<label class="f">Repetir cada semana hasta (opcional)<input type="date" name="until"></label>':''}
   <label class="f">Notas<textarea name="notes" rows="2">${esc(x.notes)}</textarea></label>
   <label class="sw">Fecha destacada con cuenta atrás<input type="checkbox" name="star"${x.star?' checked':''}></label>
   ${saveRow(isNew?null:['delEvent',x.id])}</form>`);
}
on('f',{event(f,d){
  const v=Object.fromEntries(new FormData(f)),dur=Number(v.dur);
  if(!v.date||!v.start)return formErr(f,'Falta la fecha o la hora.');
  if(!Number.isInteger(dur)||dur<5||dur>1440)return formErr(f,'La duración debe estar entre 5 y 1440 minutos.');
  if(v.type==='exam'&&!v.subj&&!v.title.trim())return formErr(f,'Elige una asignatura o escribe un título.');
  if(v.until&&v.until<v.date)return formErr(f,'La repetición debe terminar después de la fecha.');
  const o={type:v.type,subj:v.subj,title:v.title.trim(),date:v.date,start:v.start,dur,place:v.place.trim(),notes:v.notes.trim(),star:!!v.star};
  closeSheet();if(app.view==='cal')app.cur=o.date;
  mutate(['events'],S=>{
    if(!d.id){const e=event(o);S.events.push(...(v.until?weekly(e,v.until):[e]));return}
    const e=find(d.id),moved=['date','start','dur','subj','type'].some(k=>e[k]!==o[k]);Object.assign(e,o);if(moved)e.auto=false;
  },d.id?'Cambios guardados':v.until?'Eventos guardados':'Guardado en el calendario');
}});
on('a',{
  editEvent:(el,d)=>eventForm(find(d.id)),
  doneEvent:(el,d)=>mutate(['events'],()=>{const e=find(d.id);e.done=!e.done}),
  delEvent(el,d){const e=find(d.id),later=e.series?app.S.events.filter(x=>x.series===e.series&&x.date>e.date).length:0;
    if(!later){closeSheet();return mutate(['events'],S=>S.events=S.events.filter(x=>x.id!==e.id),'Evento eliminado')}
    sheet('Este evento se repite',`<div class="g"><button class="btn danger" data-a="delSeries" data-id="${esc(e.id)}" data-one="1">Eliminar solo este</button><button class="btn danger" data-a="delSeries" data-id="${esc(e.id)}">Eliminar este y los ${later} siguientes</button><button class="btn" data-a="close">Cancelar</button></div>`)},
  delSeries(el,d){const e=find(d.id);closeSheet();mutate(['events'],S=>S.events=S.events.filter(x=>d.one?x.id!==e.id:!(x.series===e.series&&x.date>=e.date)),'Eliminado')},
  doneTask:(el,d)=>mutate(['tasks'],S=>{const t=S.tasks.find(t=>t.id===d.id);t.done=!t.done}),
  delTask:(el,d)=>mutate(['tasks'],S=>S.tasks=S.tasks.filter(t=>t.id!==d.id),'Tarea borrada'),
  newTask:(el,d)=>taskForm(d.id||''),
  newEvent:(el,d)=>eventForm(null,{type:d.t||'other',...(d.id?{subj:d.id}:{}),...(d.d?{date:d.d}:{}),...(d.s?{start:d.s}:{})}),
});
export function taskForm(subj=''){
  sheet('Nueva tarea',`<form class="g" data-f="task"><label class="f">Tarea<input name="text" maxlength="200" required autocomplete="off"></label>
   <label class="f">Asignatura<select name="subj">${opts([['','General'],...app.S.subjects.map(s=>[s.id,s.name])],subj)}</select></label>${saveRow()}</form>`);
}
on('f',{task(f){const v=Object.fromEntries(new FormData(f)),text=v.text.trim();if(!text)return formErr(f,'Escribe la tarea.');closeSheet();mutate(['tasks'],S=>S.tasks.push({id:uid(),subj:v.subj,text,done:false}),'Tarea guardada')}});
