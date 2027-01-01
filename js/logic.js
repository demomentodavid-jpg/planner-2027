import {addD,diffD,tm,dow,monday,uid,r2,iso,pad} from './util.js';

/* ---------- Agenda ---------- */
export const TYPES={exam:'Examen',study:'Estudio',review:'Repaso',class:'Clase',work:'Trabajo',gym:'Gym',other:'Otro',buffer:'Hueco libre'};
export const AREAS={exam:['Exámenes',['exam']],study:['Estudio',['study','review','buffer']],class:['Clases',['class']],work:['Trabajo',['work']],gym:['Gym',['gym']],other:['Otros',['other']]};
export const areaOf=t=>Object.keys(AREAS).find(k=>AREAS[k][1].includes(t));
const byTime=(a,b)=>(a.date+a.start).localeCompare(b.date+b.start);
export const isStudy=e=>e.type==='study'||e.type==='review';
export const dayEvents=(evs,d)=>evs.filter(e=>e.date===d).sort(byTime);
const ahead=(e,t,m)=>e.date>t||(e.date===t&&tm(e.start)+e.dur>m);
export const nextExams=(evs,t,m)=>evs.filter(e=>e.type==='exam'&&ahead(e,t,m)).sort(byTime);
export const nextStar=(evs,t,m)=>evs.filter(e=>e.star&&ahead(e,t,m)).sort(byTime)[0]||null;
export function weekly(ev,until){
  const out=[],series=uid();
  for(let d=ev.date;d<=until&&out.length<60;d=addD(d,7))out.push({...ev,id:uid(),date:d,series,done:false});
  return out;
}
export function lanes(evs){
  const l=[],pos={};
  evs.forEach(e=>{const s=tm(e.start);let i=l.findIndex(x=>x<=s);if(i<0){i=l.length;l.push(0)}l[i]=s+e.dur;pos[e.id]=i});
  return{n:Math.max(1,l.length),pos};
}

/* ---------- Estudio ---------- */
export function subjStats(S,id,t,m){
  const ev=S.events.filter(e=>e.subj===id&&!e.extra&&isStudy(e)&&(e.done||ahead(e,t,m)));
  return{planned:ev.length,done:ev.filter(e=>e.done).length,exam:nextExams(S.events,t,m).find(e=>e.subj===id)||null,
    min:S.log.filter(l=>l.subj===id).reduce((a,l)=>a+l.min,0)};
}
export function dayMinutes(S){
  const m={},lg=new Set(S.log.map(l=>l.date));
  S.log.forEach(l=>m[l.date]=(m[l.date]||0)+l.min);
  S.events.forEach(e=>{if(e.done&&!lg.has(e.date)&&isStudy(e))m[e.date]=(m[e.date]||0)+e.dur});
  return m;
}
export function studyStreak(dm,t){let n=0;for(let d=dm[t]?t:addD(t,-1);dm[d];d=addD(d,-1))n++;return n}

export function makePlan(S,o,t,m){
  const from=!o.from||o.from<t?t:o.from,sub=id=>S.subjects.find(s=>s.id===id);
  const exams=S.events.filter(e=>e.type==='exam'&&e.date>=from&&sub(e.subj)).sort(byTime);
  if(!exams.length)return null;
  const last=exams.at(-1).date,exDays=new Set(exams.map(e=>e.date));
  const fixed=S.events.filter(e=>(!e.auto||e.done)&&e.type!=='exam');
  const parts=[[o.ms,o.me],[o.as,o.ae]],slots=[];
  for(let d=from;d<last;d=addD(d,1)){
    if(exDays.has(d)||(!o.weekend&&dow(d)>4))continue;
    parts.forEach((p,k)=>{
      const a=tm(p[0]),b=tm(p[1]);if(b<=a)return;
      const off=o.off.some(x=>x===d||x===d+(k?':T':':M'));
      const busy=off||fixed.some(e=>e.date===d&&tm(e.start)<b&&tm(e.start)+e.dur>a)||(d===t&&m>a+30);
      slots.push({date:d,part:k,subj:null,kind:busy?'busy':null});
    });
  }
  const free=s=>!s.kind,tgt={},cnt={};
  exams.forEach(e=>{const s=sub(e.subj);
    tgt[e.id]=s.rev?0:Math.max(0,o.n[s.diff]-S.events.filter(x=>x.subj===e.subj&&x.done&&!x.extra&&isStudy(x)).length);cnt[e.id]=0});
  const put=(s,e,k)=>{s.kind=k;s.subj=e.subj;cnt[e.id]++};
  exams.forEach(e=>slots.filter(s=>s.date===addD(e.date,-1)&&free(s)).forEach(s=>put(s,e,'review')));
  const fr=slots.filter(s=>free(s)&&s.date>=addD(exams[0].date,-10));
  for(let i=0;i<o.buf&&fr.length;i++){const s=fr[Math.floor((i+.5)*fr.length/o.buf)];if(s&&free(s))s.kind='buffer'}
  exams.forEach(e=>{
    let i=slots.findIndex(s=>s.date>=addD(e.date,-1));if(i<0)i=slots.length;
    for(let j=i-1;j>=0&&cnt[e.id]<tgt[e.id];j--){
      const s=slots[j];if(s.kind==='busy'||s.kind==='buffer')continue;
      if(!free(s)||diffD(s.date,e.date)>o.direct)break;put(s,e,'study');
    }
  });
  for(let j=slots.length-1;j>=0;j--){
    const s=slots[j];if(!free(s))continue;
    const c=exams.filter(e=>e.date>s.date&&cnt[e.id]<tgt[e.id]);if(!c.length)continue;
    const other=slots.find(x=>x!==s&&x.date===s.date&&x.subj),nx=slots.slice(j+1).find(x=>x.subj);
    let c2=c.filter(e=>{const far=diffD(s.date,e.date)>3;return !(far&&o.mix&&other&&other.subj===e.subj)&&!(far&&nx&&nx.subj===e.subj)});
    if(!c2.length)c2=c;
    const sc=e=>(tgt[e.id]-cnt[e.id])/tgt[e.id]/Math.sqrt(diffD(s.date,e.date));
    put(s,c2.reduce((a,b)=>sc(b)>sc(a)?b:a),'study');
  }
  const blocks=slots.filter(s=>s.subj||s.kind==='buffer').map(s=>event({type:s.kind,subj:s.subj||'',date:s.date,start:parts[s.part][0],
    dur:tm(parts[s.part][1])-tm(parts[s.part][0]),auto:true,notes:s.kind==='review'?'Día antes del examen: solo repasar.':''}));
  const warn=exams.filter(e=>cnt[e.id]<tgt[e.id]).map(e=>`A ${sub(e.subj).name} le faltan ${tgt[e.id]-cnt[e.id]} sesiones: no quedan huecos libres antes del examen.`);
  return{slots,blocks,exams,tgt,cnt,warn,from,last};
}
export const applyPlan=(events,p)=>events.filter(e=>!(e.auto&&!e.done&&e.date>=p.from)).concat(p.blocks);
export const event=o=>({id:uid(),type:'other',subj:'',date:'',start:'09:00',dur:60,place:'',title:'',notes:'',done:false,auto:false,extra:false,star:false,series:'',...o});

/* ---------- Pomodoro ---------- */
export const isWork=m=>m==='short'||m==='long';
export const newRun=(p,t,subj='')=>({mode:'short',endAt:null,left:p.short*60,count:0,subj,lastWork:'short',day:t});
export const runLeft=(R,now)=>R.endAt?Math.max(0,Math.ceil((R.endAt-now)/1000)):R.left;
// Devuelve el siguiente estado y, si acaba un trabajo, el registro que hay que guardar.
export function advance(R,p,now,finished){
  const day=iso(new Date(finished&&R.endAt?R.endAt:now)),work=isWork(R.mode);
  let count=R.day===day?R.count:0,log=null,next;
  if(work){if(finished){log={date:day,subj:R.subj,min:p[R.mode]};count++}next=finished&&count%p.every===0?'lb':'sb'}
  else next=R.lastWork;
  return{log,run:{...R,day,count,mode:next,lastWork:work?R.mode:R.lastWork,left:p[next]*60,endAt:finished&&p.auto?now+p[next]*60000:null}};
}

/* ---------- Gym ---------- */
export const doneSets=e=>e.sets.filter(s=>+s.r>0).length;
export const routineOn=(gym,d)=>gym.routines.find(r=>r.days.includes(dow(d)))||null;
export function lastSets(gym,n){
  const w=[...gym.workouts].sort((a,b)=>b.date.localeCompare(a.date)).find(w=>w.ex.some(e=>e.n===n));
  return w?w.ex.find(e=>e.n===n).s:[];
}
export function startDraft(gym,r,date){
  return{date,rid:r.id,name:r.name,ex:r.ex.map(n=>draftEx(gym,n))};
}
export function draftEx(gym,n){const l=lastSets(gym,n),k=Math.max(3,l.length);
  return{n,sets:Array.from({length:k},(_,i)=>({w:String((l[i]||l.at(-1)||[''])[0]??''),r:'',i:''}))}}
export function finishDraft(d){
  const ex=d.ex.filter(e=>doneSets(e));if(!ex.length)return null;
  const n=v=>{const x=parseFloat(String(v).replace(',','.'));return Number.isFinite(x)?x:null};
  return{id:uid(),date:d.date,name:d.name,pct:Math.round(ex.length/d.ex.length*100),
    ex:ex.map(e=>({n:e.n,s:e.sets.filter(s=>+s.r>0).map(s=>[n(s.w),n(s.r),n(s.i)])}))};
}
export function gymWeek(gym,t){
  const a=monday(t),b=addD(a,6),done=new Set(gym.workouts.filter(w=>w.date>=a&&w.date<=b).map(w=>w.date));
  return{done:done.size,goal:new Set(gym.routines.flatMap(r=>r.days)).size};
}

/* ---------- Dinero ---------- */
export const delta=(x,id)=>x.type==='t'?(x.to===id?x.amount:0)-(x.acc===id?x.amount:0):x.acc===id?(x.type==='i'?x.amount:-x.amount):0;
export const balance=(M,a)=>r2(a.initial+M.tx.reduce((s,x)=>s+delta(x,a.id),0));
export const total=M=>r2(M.accs.reduce((s,a)=>s+balance(M,a),0));
export const sumT=(tx,type)=>r2(tx.filter(x=>x.type===type).reduce((s,x)=>s+x.amount,0));
export const monthTx=(M,ym)=>M.tx.filter(x=>x.date.startsWith(ym));
export function byCat(tx){const m={};tx.filter(x=>x.type==='g').forEach(x=>m[x.cat]=r2((m[x.cat]||0)+x.amount));return Object.entries(m).sort((a,b)=>b[1]-a[1])}
export function periodRange(p,t){
  if(p==='week')return[monday(t),addD(monday(t),6)];
  if(p==='all')return['0000','9999'];
  const[y,m]=t.split('-').map(Number),d=new Date(y,m-1-(p==='prev'?1:0),1);
  return[iso(d),iso(new Date(d.getFullYear(),d.getMonth()+1,0))];
}
export function moneySummary(M,acc,[a,b]){
  const tx=M.tx.filter(x=>x.date>=a&&x.date<=b&&(!acc||x.acc===acc||x.to===acc));
  const out=sumT(tx.filter(x=>!acc||x.acc===acc),'g');
  const inn=r2(sumT(tx.filter(x=>!acc||x.acc===acc),'i')+(acc?tx.filter(x=>x.type==='t'&&x.to===acc).reduce((s,x)=>s+x.amount,0):0));
  return{tx,out,inn};
}
// Añade los traspasos mensuales pendientes. Cada mes se hace una sola vez.
export function applyRec(M,t){
  const r=M.rec;if(!r||!r.on)return 0;
  let[y,m]=r.start.split('-').map(Number),n=0;const now=t.slice(0,7);
  for(let k=`${y}-${pad(m)}`;k<=now;k=`${y}-${pad(m)}`){
    if(!r.done.includes(k)){r.done.push(k);n++;M.tx.push({id:uid(),type:'t',amount:r.amount,cat:'Traspaso',acc:r.from,to:r.to,note:'Traspaso mensual',date:k+'-01',time:'09:00'})}
    if(++m>12){m=1;y++}
  }
  return n;
}

// Gastos fijos: cada uno se apunta el día que toca, una vez al mes. Si el mes es más corto, el último día.
export const fixDate=(f,ym)=>{const[y,m]=ym.split('-').map(Number);return ym+'-'+pad(Math.min(f.day,new Date(y,m,0).getDate()))};
const nextYm=ym=>{const[y,m]=ym.split('-').map(Number);return m>11?`${y+1}-01`:`${y}-${pad(m+1)}`};
export function nextFix(f,t){let k=f.start>t.slice(0,7)?f.start:t.slice(0,7);while(f.done.includes(k)||fixDate(f,k)<t)k=nextYm(k);return fixDate(f,k)}
// Un gasto nuevo empieza en su próximo día: si este mes ya pasó, el mes que viene.
export const fixStart=(day,t)=>{const k=t.slice(0,7);return fixDate({day},k)<t?nextYm(k):k};
export function applyFix(M,t){
  let n=0;for(const f of M.fix||[])for(let k=f.start;k<=t.slice(0,7);k=nextYm(k)){
    const date=fixDate(f,k);if(date>t||f.done.includes(k))continue;
    f.done.push(k);n++;M.tx.push({id:uid(),type:'g',amount:f.amount,cat:f.cat,acc:f.acc,note:f.name,date,time:'09:00'})}
  return n;
}
export const applyAuto=(M,t)=>applyRec(M,t)+applyFix(M,t);

/* ---------- Hábitos ---------- */
export const habitOn=(h,d)=>h.days.includes(dow(d));
export function habitStreak(h,t){
  const done=new Set(h.log);let n=0,d=done.has(t)?t:addD(t,-1);
  for(let i=0;i<800;i++,d=addD(d,-1)){if(!habitOn(h,d))continue;if(!done.has(d))break;n++}
  return n;
}
