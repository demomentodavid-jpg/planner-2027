import {event,newRun} from './logic.js';
import {today,uid} from './util.js';

export const VERSION=1;
export const COLORS=['#e8643c','#3d6fe0','#2fa36b','#c9a227','#9b5de5','#e04f8a','#1fa3b5','#7a6a58'];
export const CATS={
  g:[['Supermercado','🛒'],['Restaurantes','🍴'],['Café','☕'],['Ropa','👕'],['Gasolina','⛽'],['Transporte','🚌'],['Hogar','🏠'],['Ocio','🎬'],['Suscripciones','🔁'],['Gym','🏋️'],['Salud','💊'],['Otros','•']],
  i:[['Nómina','💼'],['Bizum','📲'],['Extra','✨'],['Regalo','🎁'],['Otros','•']]};
const R=(name,days,ex)=>({id:uid(),name,days,ex});
export function blank(){
  const pomo={short:25,long:50,sb:5,lb:15,every:4,auto:false,sound:true};
  const a={id:'principal',name:'Cuenta principal',initial:0},b={id:'mensual',name:'Cuenta mensual',initial:0},c={id:'efectivo',name:'Efectivo',initial:0};
  return{v:VERSION,updated:0,created:today(),lastBackup:null,name:'',theme:'dark',hide:[],
    subjects:[],events:[],tasks:[],log:[],habits:[],
    plan:{from:'',ms:'09:00',me:'13:00',as:'16:00',ae:'20:00',buf:3,weekend:true,mix:true,direct:4,n:{1:5,2:8,3:11},off:[]},
    pomo,run:newRun(pomo,today()),rest:null,
    gym:{draft:null,workouts:[],weights:{},routines:[
      R('Push',[0],['Press superior en Smith','Press plano en Smith','Aperturas en pec deck','Elevaciones unilaterales de hombro (brazo izquierdo)','Elevaciones unilaterales de hombro (brazo derecho)','Extensión de tríceps con barra en V','Extensión katana con barra en V']),
      R('Pull',[1],['Jalón al pecho con agarre abierto','Remo con agarre abierto','Low row','Pullover','Face pull','Curl de bíceps con mancuernas','Curl martillo con mancuernas']),
      R('Pierna',[2],[]),
      R('Brazo',[3],['Extensión de tríceps con barra en V','Extensión katana','Extensión unilateral cruzada en polea (brazo izquierdo)','Extensión unilateral cruzada en polea (brazo derecho)','Elevaciones laterales en máquina','Press militar en máquina','Curl martillo en polea','Curl predicador en máquina']),
      R('Pecho y espalda',[4],['Press superior en Smith','Jalón al pecho con agarre abierto','Press plano en Smith','Remo abierto en máquina','Aperturas en pec deck','Pullover en polea'])]},
    money:{tx:[],accs:[a,b,c],rec:null,fix:[],acc:'',period:'month'}};
}

/* Comprueba un estado leído de un archivo y lo reconstruye campo a campo.
   Si algo no cuadra lanza un error y no se cambia nada. */
const bad=w=>{throw new Error('El archivo no es válido: '+w)};
const realDate=v=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===v};
const str=(v,w,max=2000)=>v==null?'':typeof v==='string'?v.slice(0,max):bad(w);
const id=(v,w)=>typeof v==='string'&&v&&v.length<80?v:bad(w);
const date=(v,w)=>realDate(v)?v:bad(w);
const time=(v,w)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:bad(w);
const n=(v,w,a=-1e9,b=1e9)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b?v:bad(w);
const arr=(v,w)=>Array.isArray(v)?v:bad(w);
const obj=(v,w)=>v&&typeof v==='object'&&!Array.isArray(v)?v:bad(w);
const one=(v,l,w)=>l.includes(v)?v:bad(w);
const days=(v,w)=>[...new Set(arr(v,w).map(d=>n(d,w,0,6)))];
const nn=(v,w)=>v===null||v===''||v===undefined?null:n(v,w,0,1e5);
export function normalize(x){
  obj(x,'no contiene datos');if(x.v!==VERSION)bad('es de otra versión');
  const g=obj(x.gym,'gym'),M=obj(x.money,'dinero'),p=obj(x.plan,'plan'),po=obj(x.pomo,'pomodoro'),r=obj(x.run,'pomodoro');
  const accs=arr(M.accs,'cuentas').map(a=>({id:id(a.id,'cuenta'),name:str(a.name,'cuenta',24)||bad('cuenta'),initial:n(a.initial,'saldo')}));
  if(!accs.length)bad('no hay cuentas');
  const acc=v=>accs.some(a=>a.id===v)?v:bad('cuenta desconocida');
  const modes=['short','long','sb','lb'],ym=v=>/^\d{4}-(0[1-9]|1[0-2])$/.test(v)?v:bad('traspaso mensual');
  const pomo={auto:!!po.auto,sound:!!po.sound,every:n(po.every,'pomodoro',2,10)};modes.forEach(k=>pomo[k]=n(po[k],'pomodoro',1,180));
  return{v:VERSION,updated:n(x.updated||0,'fecha',0,1e15),created:date(x.created,'fecha'),lastBackup:x.lastBackup==null?null:date(x.lastBackup,'copia'),
    name:str(x.name,'nombre',30),theme:one(x.theme,['dark','light'],'tema'),hide:arr(x.hide,'filtros').filter(h=>typeof h==='string'),
    subjects:arr(x.subjects,'asignaturas').map(s=>({id:id(s.id,'asignatura'),name:str(s.name,'asignatura',40),course:str(s.course,'curso',10),diff:one(s.diff,[1,2,3],'prioridad'),rev:!!s.rev,color:/^#[0-9a-f]{6}$/i.test(s.color)?s.color:bad('color')})),
    events:arr(x.events,'eventos').map(e=>event({id:id(e.id,'evento'),type:one(e.type,['exam','study','review','class','work','gym','other','buffer'],'tipo de evento'),subj:str(e.subj,'evento',80),date:date(e.date,'fecha de evento'),start:time(e.start,'hora de evento'),dur:n(e.dur,'duración',5,1440),place:str(e.place,'lugar'),title:str(e.title,'título'),notes:str(e.notes,'notas'),done:!!e.done,auto:!!e.auto,extra:!!e.extra,star:!!e.star,series:str(e.series,'serie',80)})),
    tasks:arr(x.tasks,'tareas').map(t=>({id:id(t.id,'tarea'),subj:str(t.subj,'tarea',80),text:str(t.text,'tarea',200),done:!!t.done})),
    log:arr(x.log,'registro').map(l=>({date:date(l.date,'registro'),subj:str(l.subj,'registro',80),min:n(l.min,'registro',0,1440)})),
    habits:arr(x.habits,'hábitos').map(h=>({id:id(h.id,'hábito'),name:str(h.name,'hábito',40),days:days(h.days,'hábito'),log:[...new Set(arr(h.log,'hábito').map(d=>date(d,'hábito')))]})),
    plan:{from:p.from?date(p.from,'plan'):'',ms:time(p.ms,'plan'),me:time(p.me,'plan'),as:time(p.as,'plan'),ae:time(p.ae,'plan'),buf:n(p.buf,'plan',0,10),weekend:!!p.weekend,mix:!!p.mix,direct:n(p.direct,'plan',0,14),
      n:Object.fromEntries([1,2,3].map(k=>[k,n(obj(p.n,'plan')[k],'plan',1,40)])),off:arr(p.off,'plan').map(o=>(date(String(o).slice(0,10),'plan'),/^.{10}(:[MT])?$/.test(o)?o:bad('plan')))},
    pomo,run:{mode:one(r.mode,modes,'pomodoro'),lastWork:one(r.lastWork,['short','long'],'pomodoro'),endAt:r.endAt==null?null:n(r.endAt,'pomodoro',0,1e15),left:n(r.left,'pomodoro',0,1e5),count:n(r.count,'pomodoro',0,1e4),subj:str(r.subj,'pomodoro',80),day:date(r.day,'pomodoro')},
    rest:x.rest==null?null:n(x.rest,'descanso',0,1e15),
    gym:{routines:arr(g.routines,'rutinas').map(q=>({id:id(q.id,'rutina'),name:str(q.name,'rutina',40),days:days(q.days,'rutina'),ex:arr(q.ex,'rutina').map(e=>str(e,'ejercicio',120))})),
      workouts:arr(g.workouts,'entrenos').map(w=>({id:id(w.id,'entreno'),date:date(w.date,'entreno'),name:str(w.name,'entreno',40),pct:n(w.pct,'entreno',0,100),ex:arr(w.ex,'entreno').map(e=>({n:str(e.n,'ejercicio',120),s:arr(e.s,'series').map(s=>{arr(s,'series');return[nn(s[0],'peso'),nn(s[1],'repeticiones'),nn(s[2],'RIR')]})}))})),
      weights:Object.fromEntries(Object.entries(obj(g.weights,'peso')).map(([d,k])=>[date(d,'peso'),n(k,'peso',20,400)])),
      draft:g.draft==null?null:{date:date(g.draft.date,'borrador'),rid:str(g.draft.rid,'borrador',80),name:str(g.draft.name,'borrador',40),ex:arr(g.draft.ex,'borrador').map(e=>({n:str(e.n,'borrador',120),sets:arr(e.sets,'borrador').map(s=>({w:str(s.w,'borrador',10),r:str(s.r,'borrador',10),i:str(s.i,'borrador',10)}))}))}},
    money:{accs,acc:M.acc?acc(M.acc):'',period:one(M.period,['week','month','prev','all'],'periodo'),
      tx:arr(M.tx,'movimientos').map(t=>{const o={id:id(t.id,'movimiento'),type:one(t.type,['g','i','t'],'movimiento'),amount:n(t.amount,'importe',0.01),cat:str(t.cat,'categoría',40),acc:acc(t.acc),note:str(t.note,'nota',60),date:date(t.date,'movimiento'),time:time(t.time,'movimiento')};if(o.type==='t')o.to=acc(t.to);return o}),
      rec:M.rec==null?null:{on:!!M.rec.on,from:acc(M.rec.from),to:acc(M.rec.to),amount:n(M.rec.amount,'traspaso mensual',0.01),start:ym(M.rec.start),done:arr(M.rec.done,'traspaso mensual').map(ym)},
      fix:arr(M.fix??[],'gastos fijos').map(f=>({id:id(f.id,'gasto fijo'),name:str(f.name,'gasto fijo',40)||bad('gasto fijo'),amount:n(f.amount,'gasto fijo',0.01),cat:str(f.cat,'gasto fijo',40),acc:acc(f.acc),day:Number.isInteger(f.day)?n(f.day,'gasto fijo',1,31):bad('gasto fijo'),start:ym(f.start),done:arr(f.done,'gasto fijo').map(ym)}))}};
}
export const pack=S=>JSON.stringify({app:'planner-2027',saved:new Date().toISOString(),state:S});
export function unpack(text){
  let x;try{x=JSON.parse(text)}catch{bad('no se puede leer')}
  if(!x||x.app!=='planner-2027')bad('no es una copia de Planner 2027');
  return normalize(x.state);
}
