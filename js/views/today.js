import {app,view,on,mutate,sheet,closeSheet,ic,check,bar,dayPick,pickedDays,saveRow,formErr,commit,render,go} from '../app.js';
import * as L from '../logic.js';
import {esc,today,nowMin,addD,diffD,monday,pd,fmtD,fmtS,DL,DIAL,dow,cap,eur,uid,MES} from '../util.js';
import {row,task,sub,title,eventForm,taskForm} from './events.js';
import {txForm} from './money.js';import {weightForm} from './gym.js';
import {exportCopy,settings} from './settings.js';

const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent),installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
export const weekStrip=(d,cls,on)=>{const a=monday(d),ex=new Set(app.S.events.filter(e=>e.type==='exam'||e.star).map(e=>e.date));
  return `<div class="wk ${cls}">${DL.map((l,i)=>{const x=addD(a,i);return `<button data-a="day" data-d="${x}" class="${x===on?'on':''}${ex.has(x)?' x':''}" aria-label="${fmtD(x)}"${x===on?' aria-current="date"':''}>${l}<b>${pd(x).getDate()}</b></button>`}).join('')}</div>`};

function hero(t){
  const S=app.S,ex=L.nextExams(S.events,t,nowMin())[0],e=ex||L.nextStar(S.events,t,nowMin());let h;
  if(e){const n=diffD(t,e.date),st=ex&&ex.subj?L.subjStats(S,ex.subj,t,nowMin()):null;
    h=`<div class="row" style="align-items:flex-end"><div><p class="o">${ex?'Próximo examen':'Próxima fecha'}</p><h2>${esc(ex&&!e.title&&sub(e.subj)?sub(e.subj).name:title(e))}</h2><p class="o">${cap(fmtD(e.date))}, ${e.start}</p></div>
     <p class="n num"${n?'':' style="font-size:44px"'}>${n||'Hoy'}${n?`<span class="o" style="display:block;font-size:14px;letter-spacing:0;font-weight:500;line-height:1.6">${n===1?'día':'días'}</span>`:''}</p></div>
     ${st&&st.planned?`<div style="margin-top:12px;--ink:currentColor">${bar(st.done/st.planned,'var(--study)')}<p class="o" style="margin-top:6px">${st.done} de ${st.planned} sesiones hechas</p></div>`:''}`;
  }else{const r=L.routineOn(S.gym,t),w=S.gym.workouts.find(w=>w.date===t);
    h=`<p class="o">${r?'Hoy toca':'Hoy'}</p><h2>${esc(r?r.name:'Día de descanso')}</h2><p class="o">${w?`Entreno guardado · ${w.pct} %`:r?`${r.ex.length} ejercicios`:'Sin rutina para hoy'}</p>`}
  return `<section class="hero">${h}${weekStrip(t,'',t)}</section>`;
}
view('today',()=>{
  const S=app.S,t=today(),h=new Date().getHours(),greet=h<6||h>=21?'Buenas noches':h<14?'Buenos días':'Buenas tardes';
  const evs=L.dayEvents(S.events,t),r=L.routineOn(S.gym,t),noGym=r&&!evs.some(e=>e.type==='gym')&&!S.gym.workouts.some(w=>w.date===t);
  const gw=L.gymWeek(S.gym,t),ym=t.slice(0,7),spent=L.sumT(L.monthTx(S.money,ym),'g');
  const hs=S.habits.filter(x=>L.habitOn(x,t)),tasks=S.tasks.filter(x=>!x.done);
  const has=S.events.length||S.money.tx.length||S.gym.workouts.length,late=has&&diffD(S.lastBackup||S.created,t)>=14;
  const left=L.runLeft(S.run,Date.now()),pom=S.run.endAt||left<S.pomo[S.run.mode]*60;
  return `<header class="row" style="margin-bottom:12px"><p class="mut sm nw">${cap(DIAL[dow(t)])}, ${fmtS(t)}</p><div style="display:flex;gap:6px;align-items:center">
    <div class="tog" role="group" aria-label="Aspecto"><button data-a="theme" data-t="dark" aria-pressed="${S.theme==='dark'}">${ic('moon')}Dark</button><button data-a="theme" data-t="light" aria-pressed="${S.theme==='light'}">${ic('sun')}Light</button></div>
    <button class="ib" data-a="settings" aria-label="Ajustes">${ic('gear')}</button></div></header>
   <h1 style="margin-bottom:14px">${greet}${S.name?', '+esc(S.name):''}</h1>
   ${isIOS&&!installed?`<div class="note"><b>Instálala antes de meter datos</b><span>Pulsa Compartir y «Añadir a pantalla de inicio». La app instalada guarda sus datos aparte de Safari.</span></div>`:''}
   ${!S.name&&!has?`<div class="note"><b>Empecemos</b><span>Pon tu nombre o importa el archivo con tus datos.</span><button class="btn" data-a="settings">Abrir ajustes</button></div>`:''}
   ${late?`<div class="note"><b>Haz una copia de seguridad</b><span>${S.lastBackup?`La última es del ${fmtS(S.lastBackup)}.`:'Todavía no has guardado ninguna.'}</span><button class="btn" data-a="backup">Guardar copia</button></div>`:''}
   ${hero(t)}
   ${pom?`<button class="card row" style="width:100%;margin-bottom:10px" data-a="go" data-v="study" data-k="st" data-t="pomo"><b>${L.isWork(S.run.mode)?'Pomodoro':'Descanso'}${S.run.endAt?'':' en pausa'}</b><b class="num" data-clock></b></button>`:''}
   <section class="card"><div class="row"><h2>Tu día</h2><button class="link" data-a="newEvent">Añadir</button></div>
    ${noGym?`<div class="ev" style="--c:var(--gym)"><span class="t">Hoy</span><i></i><button class="b" data-a="go" data-v="gym" data-k="gt" data-t="train"><h3>Toca ${esc(r.name)}</h3><span class="mut sm">Abrir entreno</span></button>${ic('right')}</div>`:''}
    ${evs.map(e=>row(e)).join('')||(noGym?'':'<p class="mut sm" style="padding:10px 0">No tienes nada apuntado para hoy.</p>')}</section>
   <div class="g2" style="margin-top:10px"><button class="card stat" style="background:var(--gym-bg)" data-a="go" data-v="gym"><span class="mut sm">Gym esta semana</span><span class="big num">${gw.done} de ${gw.goal}</span>${bar(gw.goal?gw.done/gw.goal:0,'var(--gym)')}</button>
    <button class="card stat" style="background:var(--money-bg)" data-a="go" data-v="money"><span class="mut sm">Gastado en ${MES[+ym.slice(5)-1]}</span><span class="big num" style="font-size:${spent>=1000?23:28}px">${eur(spent)}</span><span class="mut xs">Todas las cuentas</span></button></div>
   <div class="sec"><h2>Hábitos</h2><button class="link" data-a="habits">${S.habits.length?'Editar':'Crear'}</button></div>
   ${hs.length?`<section class="card" style="padding:6px 12px">${hs.map(x=>{const n=L.habitStreak(x,t),d=x.log.includes(t);return `<div class="ti">${check('habit',x.id,d,x.name)}<span>${esc(x.name)}</span><small class="mut">${n?`${n} ${n===1?'día':'días'}`:''}</small></div>`}).join('')}</section>`
     :`<div class="empty">${S.habits.length?'Hoy no toca ningún hábito.':'Crea los hábitos que quieras mantener en 2027.'}</div>`}
   <div class="sec"><h2>Tareas</h2><button class="link" data-a="newTask">Añadir</button></div>
   ${tasks.length?`<section class="card" style="padding:6px 6px 6px 12px">${tasks.map(x=>task(x,true)).join('')}</section>`:'<div class="empty">No tienes tareas pendientes.</div>'}`;
});
const habitSheet=()=>sheet('Tus hábitos',`<div class="g">${app.S.habits.map(h=>`<div class="row"><div><h3>${esc(h.name)}</h3><p class="mut sm">${h.days.length===7?'Todos los días':[...h.days].sort().map(d=>DL[d]).join(' ')}</p></div><button class="ib q" data-a="editHabit" data-id="${esc(h.id)}" aria-label="Editar ${esc(h.name)}">${ic('edit')}</button></div>`).join('')}<button class="btn pri" data-a="editHabit">Nuevo hábito</button></div>`);
export function habitForm(h){sheet(h?'Editar hábito':'Nuevo hábito',`<form class="g" data-f="habit" data-id="${h?esc(h.id):''}"><label class="f">Nombre<input name="name" maxlength="40" value="${esc(h?.name)}" placeholder="Leer 20 minutos" autocomplete="off"></label><div class="f">Días${dayPick(h?h.days:[0,1,2,3,4,5,6])}</div>${saveRow(h&&['delHabit',h.id])}</form>`)}
on('f',{habit(f,d){const name=new FormData(f).get('name').trim(),days=pickedDays(f);if(!name)return formErr(f,'Ponle un nombre.');if(!days.length)return formErr(f,'Elige al menos un día.');closeSheet();
  mutate(['habits'],S=>{if(d.id)Object.assign(S.habits.find(h=>h.id===d.id),{name,days});else S.habits.push({id:uid(),name,days,log:[]})},'Hábito guardado')}});
on('a',{habits:()=>app.S.habits.length?habitSheet():habitForm(),editHabit:(el,d)=>habitForm(app.S.habits.find(h=>h.id===d.id)),
  delHabit(el,d){closeSheet();mutate(['habits'],S=>S.habits=S.habits.filter(h=>h.id!==d.id),'Hábito eliminado')},
  habit:(el,d)=>mutate(['habits'],S=>{const h=S.habits.find(h=>h.id===d.id),t=today();h.log=h.log.includes(t)?h.log.filter(x=>x!==t):[...h.log,t]}),
  day:(el,d)=>go('cal',{cur:d.d,cm:'day'}),
  settings,backup:exportCopy,
  add(){if(app.view==='money')return txForm();
    sheet('Añadir',`<div class="g2">${[['tx','Gasto o ingreso'],['workout','Entreno'],['exam','Examen'],['event','Evento'],['task','Tarea'],['weight','Peso'],['habit','Hábito']].map(([k,n])=>`<button class="btn" data-a="addKind" data-t="${k}">${n}</button>`).join('')}</div>`)},
  addKind(el,d){const date=app.view==='cal'?app.cur:today();
    ({tx:()=>txForm(),workout(){closeSheet();go('gym',{gt:'train'})},exam:()=>eventForm(null,{type:'exam',date}),event:()=>eventForm(null,{date}),task:()=>taskForm(),weight:()=>weightForm(),habit:()=>habitForm()})[d.t]()}
});
