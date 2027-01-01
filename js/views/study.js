import {app,view,on,mutate,commit,render,sheet,closeSheet,ic,head,seg,bar,opts,saveRow,formErr,toast,$} from '../app.js';
import * as L from '../logic.js';import {COLORS} from '../state.js';
import {esc,today,nowMin,addD,diffD,dow,pd,fmtD,fmtS,DIA,cap,hrs,uid,pad} from '../util.js';
import {task,sub} from './events.js';
const DIFF={1:'Baja',2:'Media',3:'Alta'};let plan=null;
view('study',()=>head('Estudio')+seg('st',[['subj','Asignaturas'],['plan','Plan'],['pomo','Pomodoro'],['prog','Progreso']])+({subj:subjects,plan:planner,pomo,prog})[app.st](),()=>tick());

function subjects(){
  const S=app.S,t=today();
  return `<div class="g">${S.subjects.map(s=>{const st=L.subjStats(S,s.id,t,nowMin()),e=st.exam;
   return `<article class="card g"><div class="row"><h2 style="display:flex;align-items:center;gap:10px"><i class="dot" style="--c:${s.color}"></i>${esc(s.name)}</h2><button class="ib q" data-a="editSubj" data-id="${esc(s.id)}" aria-label="Editar ${esc(s.name)}">${ic('edit')}</button></div>
    <p class="sm">${e?`<b>${cap(fmtD(e.date))}, ${e.start}</b><br><span class="mut">${e.date===t?'Es hoy':`Quedan ${diffD(t,e.date)} días`}${e.place?' · '+esc(e.place):''}</span>`:`<span class="mut">Sin examen próximo.</span> <button class="link" data-a="newEvent" data-t="exam" data-id="${esc(s.id)}">Añadir examen</button>`}</p>
    ${bar(st.planned?st.done/st.planned:0,s.color)}<p class="row mut sm"><span>${st.done} de ${st.planned} sesiones</span><span>${hrs(st.min)} en pomodoros</span></p>
    <p class="mut sm">${s.rev?'Solo repaso el día antes':'Prioridad '+DIFF[s.diff].toLowerCase()}${s.course?` · ${esc(s.course)} curso`:''}</p>
    <div style="border-top:1px solid var(--line);padding-top:4px">${S.tasks.filter(x=>x.subj===s.id).sort((a,b)=>a.done-b.done).map(x=>task(x)).join('')}<button class="link" data-a="newTask" data-id="${esc(s.id)}">Añadir tarea</button></div></article>`}).join('')||'<div class="empty">Todavía no hay asignaturas.</div>'}
   <button class="btn full" data-a="editSubj">Añadir asignatura</button></div>`;
}
function subjForm(s){
  sheet(s?'Editar asignatura':'Nueva asignatura',`<form class="g" data-f="subj" data-id="${s?esc(s.id):''}"><label class="f">Nombre<input name="name" value="${esc(s?.name)}" maxlength="40" autocomplete="off"></label>
   <div class="g2"><label class="f">Curso (opcional)<input name="course" value="${esc(s?.course)}" maxlength="10"></label><label class="f">Prioridad<select name="diff">${opts([['1','Baja'],['2','Media'],['3','Alta']],String(s?.diff||2))}</select></label></div>
   <label class="sw">Solo repasar el día antes<input type="checkbox" name="rev"${s?.rev?' checked':''}></label>
   <div class="f">Color<div class="cl">${COLORS.map((c,i)=>`<label><input type="radio" name="color" value="${c}" aria-label="Color ${i+1}"${(s?s.color===c:i===app.S.subjects.length%COLORS.length)?' checked':''}><span style="--c:${c}"></span></label>`).join('')}</div></div>${saveRow(s&&['delSubj',s.id])}</form>`);
}
on('f',{subj(f,d){const v=Object.fromEntries(new FormData(f)),name=v.name.trim();if(!name)return formErr(f,'Escribe el nombre.');const o={name,course:v.course.trim(),diff:+v.diff,rev:!!v.rev,color:v.color||COLORS[0]};closeSheet();
  mutate(['subjects'],S=>d.id?Object.assign(sub(d.id),o):S.subjects.push({id:uid(),...o}),'Asignatura guardada')}});
on('a',{editSubj:(el,d)=>subjForm(sub(d.id)),delSubj(el,d){closeSheet();mutate(['subjects','events','tasks'],S=>{S.subjects=S.subjects.filter(s=>s.id!==d.id);S.events=S.events.filter(e=>e.subj!==d.id);S.tasks=S.tasks.filter(t=>t.subj!==d.id)},'Asignatura y sus eventos eliminados')}});

function planner(){
  const S=app.S,o=S.plan,t=today(),from=!o.from||o.from<t?t:o.from;plan=L.makePlan(S,o,t,nowMin());let pv;
  if(!plan)pv='<div class="empty">Añade al menos un examen futuro para generar un plan.<button class="btn" data-a="newEvent" data-t="exam">Añadir examen</button></div>';
  else{const P=plan,ex=new Set(P.exams.map(e=>e.date));let h='';
    for(let d=P.from;d<=P.last;d=addD(d,1)){const cell=k=>{if(ex.has(d))return k?'<i class="ex"></i>':'<i class="ex">Ex.</i>';const s=P.slots.find(s=>s.date===d&&s.part===k);if(!s)return'<i></i>';if(s.kind==='buffer')return'<i class="bf">Libre</i>';if(s.kind==='busy')return'<i>–</i>';if(!s.subj)return'<i></i>';const q=sub(s.subj);return `<i class="on${s.kind==='review'?' rv':''}" style="--c:${q.color}">${esc(initials(q.name))}</i>`};
      h+=`<div><span>${DIA[dow(d)]}</span><b>${pd(d).getDate()}</b>${cell(0)}${cell(1)}</div>`}
    pv=`<div class="pv" tabindex="0" aria-label="Vista previa por días">${h}</div><p class="mut xs">Arriba la mañana y abajo la tarde. Con borde, repaso. «–», ocupado.</p>
     ${P.exams.map(e=>{const s=sub(e.subj);return `<div class="g" style="gap:5px"><p class="row sm"><span>${esc(initials(s.name))} · ${esc(s.name)}</span><b class="num nw">${s.rev?'Repaso':P.cnt[e.id]+'/'+P.tgt[e.id]}</b></p>${bar(s.rev?1:P.tgt[e.id]?P.cnt[e.id]/P.tgt[e.id]:1,s.color)}</div>`}).join('')}
     ${P.warn.map(w=>`<p class="sm neg">${esc(w)}</p>`).join('')}<button class="btn pri full" data-a="applyPlan">Aplicar al calendario</button><p class="mut xs">Sustituye las sesiones automáticas pendientes. Lo hecho y lo que has creado o movido tú se queda igual.</p>`}
  const T=(k,l)=>`<label class="f">${l}<input type="time" data-c="plan" data-k="${k}" value="${o[k]}"></label>`,N=(k,l,v)=>`<label class="f">${l}<input inputmode="numeric" data-c="plan" data-k="${k}" value="${v}"></label>`;
  return `<div class="g"><section class="card g"><h2>Vista previa</h2>${pv}</section>
   <section class="card g" style="gap:14px"><h2>Cómo repartir</h2><label class="f">Empezar el<input type="date" data-c="plan" data-k="from" value="${from}" min="${t}"></label>
    <div class="g2">${T('ms','Mañana desde')}${T('me','Mañana hasta')}${T('as','Tarde desde')}${T('ae','Tarde hasta')}${N('n1','Sesiones, baja',o.n[1])}${N('n2','Sesiones, media',o.n[2])}${N('n3','Sesiones, alta',o.n[3])}${N('buf','Huecos libres',o.buf)}</div>${N('direct','Días seguidos antes del examen',o.direct)}
    <label class="sw">Estudiar en fin de semana<input type="checkbox" data-c="plan" data-k="weekend"${o.weekend?' checked':''}></label><label class="sw">Cambiar de asignatura por la tarde<input type="checkbox" data-c="plan" data-k="mix"${o.mix?' checked':''}></label>
    <div class="f">Días sin estudiar<div class="chips">${[...o.off].sort().filter(x=>x.slice(0,10)>=t).map(x=>`<button class="chip" data-a="offDel" data-id="${x}" aria-label="Quitar ${fmtS(x.slice(0,10))}">${fmtS(x.slice(0,10))}${x.endsWith(':T')?', tarde':x.endsWith(':M')?', mañana':''} ×</button>`).join('')}</div>
     <div class="g2"><input type="date" id="offd" min="${t}" aria-label="Día sin estudiar"><select id="offp" aria-label="Parte del día">${opts([['','Todo el día'],[':M','Mañana'],[':T','Tarde']],'')}</select></div><button class="btn" data-a="offAdd">Añadir día</button></div></section></div>`;
}
const short=n=>{const w=n.split(/\s+/).filter(x=>x.length>2);return w.length>1?(w[0][0]+w[1].slice(0,2)).toUpperCase():n.slice(0,3).toUpperCase()};
// Si dos asignaturas comparten siglas, se numeran: TE1, TE2.
const initials=n=>{const k=short(n),same=app.S.subjects.filter(s=>short(s.name)===k);return same.length>1?k.slice(0,2)+(same.findIndex(s=>s.name===n)+1):k};
const LIM={n1:[1,40],n2:[1,40],n3:[1,40],buf:[0,10],direct:[0,14]};
on('c',{plan(el,d){const k=d.k,o=app.S.plan;let v=el.type==='checkbox'?el.checked:el.value;
  if(LIM[k]){v=Math.round(Number(v));if(!Number.isFinite(v)){render();return toast('Escribe un número.')}v=Math.max(LIM[k][0],Math.min(LIM[k][1],v));if(k[0]==='n'&&k.length===2)o.n[k[1]]=v;else o[k]=v}
  else{if(v==='')return render();const n={...o,[k]:v};if(n.me<=n.ms||n.ae<=n.as){render();return toast('La hora final debe ser posterior a la inicial.')}o[k]=v}
  commit();render()}});
on('a',{offAdd(){const v=$('#offd').value;if(!v)return toast('Elige un día.');mutate(['plan'],S=>S.plan.off=[...new Set([...S.plan.off,v+$('#offp').value])])},offDel:(el,d)=>mutate(['plan'],S=>S.plan.off=S.plan.off.filter(x=>x!==d.id)),
  applyPlan(){const p=L.makePlan(app.S,app.S.plan,today(),nowMin());if(!p)return;app.view='cal';app.cm='month';app.cur=p.exams[0].date;mutate(['events'],S=>S.events=L.applyPlan(S.events,p),`${p.blocks.filter(L.isStudy).length} sesiones en el calendario`);scrollTo(0,0)}});

const MODE={short:'Corto',long:'Largo',sb:'Descanso',lb:'Desc. largo'};
function pomo(){
  const S=app.S,p=S.pomo,R=S.run,t=today(),lg=S.log.filter(l=>l.date===t),count=R.day===t?R.count:0;
  return `<div class="g"><section class="card g" style="justify-items:center;gap:14px"><div class="g2" style="width:100%">${Object.entries(MODE).map(([k,n])=>`<button class="chip" style="justify-content:center;padding:0 6px" data-a="pMode" data-t="${k}" aria-pressed="${R.mode===k}">${n} · ${p[k]} min</button>`).join('')}</div>
    <div class="dial"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" stroke="var(--line)"/><circle id="arc" cx="100" cy="100" r="92" stroke="${L.isWork(R.mode)?'var(--study)':'var(--gym)'}" pathLength="100" stroke-dasharray="0 100"/></svg><div class="in"><span class="clk num" data-clock></span><span class="mut">${L.isWork(R.mode)?'Trabajo':'Descanso'}</span></div></div>
    <div class="row" style="gap:20px"><button class="ib" style="background:var(--bg)" data-a="pReset" aria-label="Reiniciar">${ic('reset')}</button><button class="play" data-a="pPlay" aria-label="${R.endAt?'Pausar':'Iniciar'}">${ic(R.endAt?'pause':'play')}</button><button class="ib" style="background:var(--bg)" data-a="pSkip" aria-label="Saltar">${ic('skip')}</button></div>
    <p class="mut sm">Descanso largo en ${p.every-count%p.every} ${p.every-count%p.every===1?'pomodoro':'pomodoros'}</p>
    <label class="f" style="width:100%">Estudiando<select data-c="pSubj">${opts([['','Sin asignatura'],...S.subjects.map(s=>[s.id,s.name])],R.subj)}</select></label></section>
   <section class="card row"><div><p class="big num">${lg.length}</p><p class="mut sm">pomodoros hoy</p></div><div><p class="big num">${hrs(lg.reduce((a,l)=>a+l.min,0))}</p><p class="mut sm">de estudio</p></div></section>
   <section class="card g" style="gap:14px"><h2>Ajustes</h2><div class="g2">${[['short','Trabajo corto'],['long','Trabajo largo'],['sb','Descanso corto'],['lb','Descanso largo']].map(([k,l])=>`<label class="f">${l} (min)<input inputmode="numeric" data-c="pSet" data-k="${k}" value="${p[k]}"></label>`).join('')}</div><label class="f">Pomodoros hasta el descanso largo<input inputmode="numeric" data-c="pSet" data-k="every" value="${p.every}"></label>
    <label class="sw">Empezar el siguiente solo<input type="checkbox" data-c="pSet" data-k="auto"${p.auto?' checked':''}></label><label class="sw">Sonido al terminar<input type="checkbox" data-c="pSet" data-k="sound"${p.sound?' checked':''}></label><p class="mut xs">El sonido solo funciona con la app abierta.</p></section></div>`;
}
const setRun=o=>{Object.assign(app.S.run,o);commit();render()};
let ac;export function audio(){try{ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}}
export function beep(){if(!ac)return;try{[0,.25,.5].forEach((t,i)=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.frequency.value=i===2?880:660;o.connect(g).connect(ac.destination);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.25,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.22);o.start(s);o.stop(s+.25)})}catch{}}
on('a',{pMode:(el,d)=>setRun({mode:d.t,endAt:null,left:app.S.pomo[d.t]*60,...(L.isWork(d.t)?{lastWork:d.t}:{})}),
  pPlay(){audio();const R=app.S.run,n=Date.now();setRun(R.endAt?{left:L.runLeft(R,n),endAt:null}:{endAt:n+R.left*1000})},
  pReset:()=>setRun({endAt:null,left:app.S.pomo[app.S.run.mode]*60}),pSkip:()=>setRun(L.advance(app.S.run,app.S.pomo,Date.now(),false).run)});
on('c',{pSubj:el=>setRun({subj:el.value}),pSet(el,d){const p=app.S.pomo,R=app.S.run;if(el.type==='checkbox')p[d.k]=el.checked;else{const v=Math.round(Number(el.value)),[a,b]=d.k==='every'?[2,10]:[1,180];if(!Number.isFinite(v)||v<a||v>b){render();return toast(`Escribe un número entre ${a} y ${b}.`)}p[d.k]=v;if(!R.endAt&&d.k===R.mode)R.left=v*60}commit();render()}});
// Se llama cada segundo desde main.js y al pintar.
export function tick(){
  const S=app.S,R=S.run,n=Date.now();
  if(R.endAt&&n>=R.endAt){const w=L.isWork(R.mode),late=n-R.endAt>60000,a=L.advance(R,S.pomo,n,true);if(a.log)S.log.push(a.log);S.run=a.run;commit();if(S.pomo.sound&&!late)beep();
    if(!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea,select'))render();toast(w?'Pomodoro completado. Toca descansar.':'Descanso terminado.');return}
  const l=L.runLeft(R,n),tx=pad(Math.floor(l/60))+':'+pad(l%60);document.querySelectorAll('[data-clock]').forEach(e=>e.textContent=tx);
  $('#arc')?.setAttribute('stroke-dasharray',`${100*(1-l/(S.pomo[R.mode]*60))} 100`);
}
function prog(){
  const S=app.S,t=today(),dm=L.dayMinutes(S),W=14,a=addD(t,-(dow(t)+7*(W-1))),ws=addD(t,-dow(t));let h='',wk=0,pw=0;
  for(let i=0;i<W*7;i++){const d=addD(a,i),m=dm[d]||0;h+=`<i style="--p:${d>t||!m?0:Math.min(100,25+m/3)}%"${d>t?' hidden':''} title="${fmtS(d)}: ${m} min"></i>`}
  for(let i=0;i<=dow(t);i++){wk+=dm[addD(ws,i)]||0;pw+=dm[addD(ws,i-7)]||0}
  const k=L.studyStreak(dm,t),mx=Math.max(1,...S.subjects.map(s=>L.subjStats(S,s.id,t,0).min));
  return `<div class="g"><section class="card g" style="gap:14px"><h2>Constancia</h2><div class="heat" role="img" aria-label="Minutos estudiados cada día en las últimas ${W} semanas">${[...'LMXJVSD'].map(x=>`<b>${x}</b>`).join('')}${h}</div><p class="mut sm">Últimas ${W} semanas. Más color, más minutos.</p></section>
   <div class="g2"><section class="card"><p class="mut sm">Esta semana</p><p class="big num" style="font-size:24px">${hrs(wk)}</p><p class="mut xs">${pw?`${hrs(pw)} la anterior a estas alturas`:'Sin datos de la anterior'}</p></section><section class="card"><p class="mut sm">Racha</p><p class="big num" style="font-size:24px">${k} ${k===1?'día':'días'}</p></section></div>
   <section class="card g" style="gap:14px"><h2>Tiempo por asignatura</h2>${S.subjects.map(s=>{const m=L.subjStats(S,s.id,t,0).min;return `<div class="g" style="gap:5px"><p class="row sm"><span>${esc(s.name)}</span><b class="nw">${hrs(m)}</b></p>${bar(m/mx,s.color)}</div>`}).join('')||'<p class="mut sm">Añade asignaturas para verlo.</p>'}</section></div>`;
}
