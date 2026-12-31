import {app,view,on,mutate,commit,render,sheet,closeSheet,ask,ic,head,seg,dayPick,pickedDays,saveRow,formErr,err,toast,$} from '../app.js';
import * as L from '../logic.js';import {audio} from './study.js';
import {esc,today,addD,monday,dow,pd,iso,fmtD,fmtS,MES,DL,cap,uid,num,nf,diffD} from '../util.js';
view('gym',()=>head('Gym')+seg('gt',[['train','Entrenar'],['hist','Mes'],['weight','Peso'],['rout','Rutinas']])+({train,hist,weight,rout})[app.gt]());

const setTx=s=>`${s[0]==null?'–':nf(s[0],2)} kg × ${s[1]}${s[2]==null?'':` · RIR ${s[2]}`}`;
function train(){
  const G=app.S.gym,t=today(),d=G.draft,r=L.routineOn(G,t);
  if(!d){const td=G.workouts.filter(w=>w.date===t),w=L.gymWeek(G,t);
    return `<section class="hero"><p class="o">${td.length?'Entreno de hoy guardado':r?'Hoy toca':'Hoy'}</p><h2>${esc(td.length?td.map(w=>`${w.name}, ${w.pct} %`).join(' · '):r?r.name:'Descanso')}</h2><p class="o">Esta semana: ${w.done} de ${w.goal}</p>${r&&!td.length?`<button class="btn full" style="margin-top:14px;background:var(--hero-ink);color:var(--hero);border:0" data-a="start" data-id="${esc(r.id)}">Empezar ${esc(r.name)}</button>`:''}</section>
     <div class="sec"><h2>${r?'Entrenar otra rutina':'Elige una rutina'}</h2></div><div class="g">${G.routines.filter(x=>td.length||x!==r).map(x=>`<button class="card row" data-a="start" data-id="${esc(x.id)}"><span><h3>${esc(x.name)}</h3><span class="mut sm">${x.ex.length} ejercicios</span></span>${ic('right')}</button>`).join('')||'<div class="empty">Crea una rutina en la pestaña Rutinas.</div>'}</div>`}
  return `<div class="row" style="margin-bottom:12px"><div><h2>${esc(d.name)}</h2><p class="mut sm">${d.date===t?'Entreno de hoy':'A medias desde el '+fmtS(d.date)}</p></div><button class="link" data-a="dropDraft">Descartar</button></div>
   <div class="g">${d.ex.map((e,i)=>{const l=L.lastSets(G,e.n);return `<section class="card"><div class="row"><h3>${esc(e.n)}</h3><span class="badge num" id="dn${i}">${L.doneSets(e)}/${e.sets.length}</span></div>${l.length?`<p class="mut xs" style="margin-top:4px">Última vez: ${l.map(s=>`${s[0]==null?'–':nf(s[0],2)}×${s[1]}`).join(', ')}</p>`:''}
     <div class="sr h"><span></span><span>Peso (kg)</span><span>Reps</span><span>RIR</span><span></span></div>
     ${e.sets.map((s,j)=>`<div class="sr"><span class="mut">${j+1}</span>${[['w','decimal','Peso'],['r','numeric','Repeticiones'],['i','numeric','RIR']].map(([k,m,n])=>`<input inputmode="${m}" maxlength="6" data-i="set" data-e="${i}" data-s="${j}" data-k="${k}" value="${esc(s[k])}" aria-label="${n}, serie ${j+1} de ${esc(e.n)}">`).join('')}<button class="ib q" style="width:36px" data-a="delSet" data-e="${i}" data-s="${j}" aria-label="Quitar serie ${j+1}">${ic('x')}</button></div>`).join('')}
     <div class="g2" style="margin-top:10px"><button class="btn" data-a="addSet" data-e="${i}">+ Serie</button><button class="btn" data-a="rest">Descanso 1:30</button></div></section>`}).join('')||'<div class="empty">Esta rutina no tiene ejercicios. Añade el primero.</div>'}
   <button class="btn full" data-a="addEx">Añadir ejercicio</button><button class="btn pri full" data-a="finish">Guardar entreno</button></div>`;
}
let dt;const later=()=>{clearTimeout(dt);dt=setTimeout(commit,250)};
on('i',{set(el,d){const e=app.S.gym.draft.ex[d.e];e.sets[d.s][d.k]=el.value;$('#dn'+d.e).textContent=`${L.doneSets(e)}/${e.sets.length}`;later()}});
const D=f=>{f(app.S.gym.draft);commit();render()};
on('a',{
  start(el,d){const G=app.S.gym,go=()=>D2(d.id);if(G.draft)ask('Hay un entreno a medias','Si empiezas otro, se descarta.','Descartar',go);else go()},
  dropDraft:()=>ask('¿Descartar este entreno?','Se borrarán las series que has apuntado.','Descartar',()=>mutate(['gym'],S=>S.gym.draft=null,'Entreno descartado')),
  addSet:(el,d)=>D(x=>{const s=x.ex[d.e].sets;s.push({w:s.at(-1)?.w||'',r:'',i:''})}),
  delSet:(el,d)=>D(x=>x.ex[d.e].sets.splice(+d.s,1)),
  addEx:()=>sheet('Añadir ejercicio',`<form class="g" data-f="ex"><label class="f">Ejercicio<input name="n" maxlength="120" autocomplete="off"></label><label class="sw">Guardarlo en la rutina<input type="checkbox" name="keep" checked></label>${saveRow()}</form>`),
  finish(){const G=app.S.gym,w=L.finishDraft(G.draft);if(!w)return toast('Apunta las repeticiones de al menos una serie.');clearTimeout(dt);stopRest();
    mutate(['gym','events'],S=>{S.gym.workouts.push(w);S.gym.draft=null;const e=S.events.find(e=>e.type==='gym'&&e.date===w.date&&!e.done);if(e)e.done=true},`${w.name} guardado al ${w.pct} %`);scrollTo(0,0)},
  rest(){audio();app.S.rest=Date.now()+90000;commit();restTick();lock()},stopRest,
});
const D2=id=>{const G=app.S.gym;G.draft=L.startDraft(G,G.routines.find(r=>r.id===id),today());commit();render();scrollTo(0,0)};
on('f',{ex(f){const v=new FormData(f),n=v.get('n').trim();if(!n)return formErr(f,'Escribe el ejercicio.');closeSheet();D(d=>{d.ex.push(L.draftEx(app.S.gym,n));const r=app.S.gym.routines.find(r=>r.id===d.rid);if(v.get('keep')&&r&&!r.ex.includes(n))r.ex.push(n)})}});

/* Descanso: se calcula con la hora real y mantiene la pantalla encendida mientras dura. */
let wl;async function lock(){try{wl=await navigator.wakeLock?.request('screen')}catch{}}
export function stopRest(){if(app.S.rest){app.S.rest=null;commit()}$('#rest').hidden=true;wl?.release().catch(()=>{});wl=null}
export function restTick(beep){const e=app.S.rest,el=$('#rest');if(!e){el.hidden=true;return}const l=Math.ceil((e-Date.now())/1000);
  if(l<=0){const late=l<-60;stopRest();if(!late){beep?.();toast('Descanso terminado. Siguiente serie.')}return}
  el.hidden=false;el.innerHTML=`<span class="num">${Math.floor(l/60)}:${String(l%60).padStart(2,'0')}</span><button class="ib" style="background:none" data-a="stopRest" aria-label="Terminar descanso">${ic('x')}</button>`}

export const monthNav=(k,ym)=>`<div class="row" style="margin-bottom:12px"><button class="ib" data-a="ym" data-k="${k}" data-n="-1" aria-label="Mes anterior">${ic('left')}</button><h2>${cap(MES[+ym.slice(5)-1])} ${ym.slice(0,4)}</h2><button class="ib" data-a="ym" data-k="${k}" data-n="1" aria-label="Mes siguiente">${ic('right')}</button></div>`;
on('a',{ym(el,d){const[y,m]=app[d.k].split('-').map(Number);app[d.k]=iso(new Date(y,m-1+ +d.n,1)).slice(0,7);render()}});
function hist(){
  const ym=app.gm,f=ym+'-01',by={};app.S.gym.workouts.forEach(w=>(by[w.date]||=[]).push(w));const n=new Date(+ym.slice(0,4),+ym.slice(5),0).getDate(),l=app.S.gym.workouts.filter(w=>w.date.startsWith(ym)).sort((a,b)=>b.date.localeCompare(a.date));
  return monthNav('gm',ym)+`<div class="month">${DL.map(x=>`<div class="h">${x}</div>`).join('')}${'<div></div>'.repeat(dow(f))}${Array.from({length:n},(_,i)=>{const d=addD(f,i),w=by[d];return `<button class="mc${d===today()?' td':''}" style="min-height:58px;${w?`background:color-mix(in srgb,var(--gym) ${20+Math.round(w[0].pct*.3)}%,var(--card))`:''}" ${w?`data-a="workout" data-id="${esc(w[0].id)}"`:'disabled'} aria-label="${fmtD(d)}${w?`: ${esc(w[0].name)}, ${w[0].pct} %`:''}"><b>${i+1}</b>${w?`<span class="xs num" style="font-weight:700">${w[0].pct}%</span>`:''}</button>`}).join('')}</div>
   <div class="sec"><h2>Entrenos</h2><span class="mut sm">${l.length}</span></div>${l.length?`<div class="g">${l.map(w=>`<button class="card row" data-a="workout" data-id="${esc(w.id)}"><span><h3>${esc(w.name)}</h3><span class="mut sm">${cap(fmtD(w.date))}</span></span><b class="num">${w.pct} %</b></button>`).join('')}</div>`:'<div class="empty">No hay entrenos guardados este mes.</div>'}`;
}
on('a',{workout(el,d){const w=app.S.gym.workouts.find(w=>w.id===d.id);sheet(w.name,`<div class="g"><p class="mut">${cap(fmtD(w.date))} · ${w.pct} % completado</p>${w.ex.map(e=>`<div><h3>${esc(e.n)}</h3>${e.s.map((s,i)=>`<p class="mut sm num">${i+1}. ${setTx(s)}</p>`).join('')}</div>`).join('')}<button class="btn danger" data-a="delWorkout" data-id="${esc(w.id)}">Eliminar entreno</button></div>`)},
  delWorkout(el,d){closeSheet();mutate(['gym'],S=>S.gym.workouts=S.gym.workouts.filter(w=>w.id!==d.id),'Entreno eliminado')}});

function weight(){
  const e=Object.entries(app.S.gym.weights).sort((a,b)=>a[0].localeCompare(b[0])),l=e.at(-1),k=x=>nf(x,1)+' kg',df=e.length>1?l[1]-e[0][1]:null;
  return `<div class="g"><section class="card g"><div class="row"><div><p class="mut sm">Peso actual</p><p class="big num">${l?k(l[1]):'–'}</p></div><button class="btn pri" data-a="newWeight">Apuntar peso</button></div>
    ${l?`<p class="mut sm">${df==null?'':`${df>0?'+':df<0?'−':''}${k(Math.abs(df))} desde el ${fmtS(e[0][0])} · `}Mínimo ${k(Math.min(...e.map(x=>x[1])))}</p>`:''}${e.length>1?plot(e.slice(-90)):'<p class="mut sm">Con dos días apuntados verás la gráfica.</p>'}</section>
    ${e.length?`<section class="card" style="padding:6px 6px 6px 16px">${e.slice(-15).reverse().map(([d,v])=>`<div class="row" style="min-height:46px"><span class="mut sm">${cap(fmtD(d))}</span><span style="display:flex;align-items:center"><b class="num nw">${k(v)}</b><button class="ib q" data-a="delWeight" data-id="${d}" aria-label="Borrar el peso del ${fmtS(d)}">${ic('x')}</button></span></div>`).join('')}</section>`:''}</div>`;
}
function plot(e){
  const W=340,H=170,l=38,r=12,t=12,b=26,v=e.map(x=>x[1]);let a=Math.min(...v),z=Math.max(...v);const q=Math.max(.5,(z-a)*.15);a-=q;z+=q;const n=Math.max(1,diffD(e[0][0],e.at(-1)[0]));
  const X=d=>l+diffD(e[0][0],d)/n*(W-l-r),Y=k=>t+(z-k)/(z-a)*(H-t-b);
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Peso del ${fmtS(e[0][0])} al ${fmtS(e.at(-1)[0])}: de ${nf(v[0])} a ${nf(v.at(-1))} kg">${[0,.5,1].map(f=>{const k=a+(z-a)*f;return `<path d="M${l} ${Y(k)}H${W-r}" stroke="var(--line)"/><text x="${l-6}" y="${Y(k)+4}" text-anchor="end">${nf(k)}</text>`}).join('')}<polyline points="${e.map(x=>X(x[0]).toFixed(1)+','+Y(x[1]).toFixed(1)).join(' ')}" fill="none" stroke="var(--gym)" stroke-width="2.5" stroke-linejoin="round"/>${e.length<32?e.map(x=>`<circle cx="${X(x[0])}" cy="${Y(x[1])}" r="3.5" fill="var(--gym)"/>`).join(''):''}<text x="${l}" y="${H-6}">${fmtS(e[0][0])}</text><text x="${W-r}" y="${H-6}" text-anchor="end">${fmtS(e.at(-1)[0])}</text></svg>`;
}
export function weightForm(){const t=today();sheet('Apuntar peso',`<form class="g" data-f="weight"><label class="f">Peso (kg)<input name="k" inputmode="decimal" value="${app.S.gym.weights[t]?String(app.S.gym.weights[t]).replace('.',','):''}" autocomplete="off"></label><label class="f">Fecha<input type="date" name="d" value="${t}" required></label>${saveRow()}</form>`)}
on('f',{weight(f){const v=new FormData(f),k=num(v.get('k')),d=v.get('d');if(k==null||k<20||k>400)return formErr(f,'Escribe un peso entre 20 y 400 kg.');if(!d)return formErr(f,'Elige la fecha.');closeSheet();mutate(['gym'],S=>S.gym.weights[d]=k,'Peso guardado')}});
on('a',{newWeight:weightForm,delWeight:(el,d)=>mutate(['gym'],S=>{delete S.gym.weights[d.id]},'Peso borrado')});

const rout=()=>`<div class="g">${app.S.gym.routines.map(r=>`<section class="card g"><div class="row"><div><h2>${esc(r.name)}</h2><p class="mut sm">${[...r.days].sort().map(d=>['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'][d]).join(', ')||'Sin día fijo'}</p></div><button class="ib q" data-a="editRout" data-id="${esc(r.id)}" aria-label="Editar ${esc(r.name)}">${ic('edit')}</button></div>${r.ex.length?`<ol class="mut sm" style="margin:0;padding-left:20px;line-height:1.7">${r.ex.map(e=>`<li>${esc(e)}</li>`).join('')}</ol>`:'<p class="mut sm">Sin ejercicios todavía.</p>'}</section>`).join('')}<button class="btn full" data-a="editRout">Añadir rutina</button></div>`;
on('a',{editRout(el,d){const r=app.S.gym.routines.find(r=>r.id===d.id);sheet(r?'Editar rutina':'Nueva rutina',`<form class="g" data-f="rout" data-id="${r?esc(r.id):''}"><label class="f">Nombre<input name="name" maxlength="40" value="${esc(r?.name)}" autocomplete="off"></label><div class="f">Días${dayPick(r?.days||[])}</div><label class="f">Ejercicios, uno por línea<textarea name="ex" rows="8">${esc(r?.ex.join('\n'))}</textarea></label>${saveRow(r&&['delRout',r.id])}</form>`)},
  delRout(el,d){closeSheet();mutate(['gym'],S=>S.gym.routines=S.gym.routines.filter(r=>r.id!==d.id),'Rutina eliminada. Tus entrenos siguen guardados.')}});
on('f',{rout(f,d){const v=new FormData(f),name=v.get('name').trim(),days=pickedDays(f),ex=[...new Set(v.get('ex').split('\n').map(x=>x.trim().slice(0,120)).filter(Boolean))];if(!name)return formErr(f,'Ponle un nombre.');
  const c=app.S.gym.routines.find(r=>r.id!==d.id&&r.days.some(x=>days.includes(x)));if(c)return formErr(f,`Ese día ya lo ocupa ${c.name}. Quítaselo primero.`);closeSheet();
  mutate(['gym'],S=>d.id?Object.assign(S.gym.routines.find(r=>r.id===d.id),{name,days,ex}):S.gym.routines.push({id:uid(),name,days,ex}),'Rutina guardada')}});
