import {app,view,on,mutate,render,commit,sheet,ic,head,seg,$,$$} from '../app.js';
import * as L from '../logic.js';
import {esc,today,nowMin,addD,monday,dow,pd,iso,tm,ts,fmtD,fmtS,MES,DL,cap,pad} from '../util.js';
import {row,color,title,end} from './events.js';import {weekStrip} from './today.js';
const PX=54;
const shown=()=>app.S.events.filter(e=>!app.S.hide.includes(L.areaOf(e.type)));
view('cal',()=>{
  const c=app.cur,d=pd(c),y=d.getFullYear(),evs=shown(),ws=monday(c),we=addD(ws,6);let t,body;
  if(app.cm==='year'){t=y;body=year(y,evs)}
  else if(app.cm==='month'){t=`${cap(MES[d.getMonth()])} ${y}`;body=month(c,evs)}
  else if(app.cm==='week'){t=`${fmtS(ws)} – ${fmtS(we)}`;body=Array.from({length:7},(_,i)=>addD(ws,i)).map(x=>{const l=L.dayEvents(evs,x);
    return `<section class="card" style="margin-bottom:8px;padding:10px 16px"><button class="row" style="width:100%;min-height:36px" data-a="day" data-d="${x}"><h3${x===today()?'':' class="mut"'}>${cap(fmtD(x))}${x===today()?' · Hoy':''}</h3>${ic('right')}</button>${l.map(e=>row(e)).join('')}</section>`}).join('')}
  else{t=cap(fmtD(c));body=weekStrip(c,'pl',c)+dayGrid(c,evs)}
  return `<header class="row" style="margin-bottom:12px"><h1 style="font-size:${app.cm==='day'?22:28}px">${t}</h1><button class="ib" data-a="search" aria-label="Buscar">${ic('search')}</button></header>
   ${seg('cm',[['year','Año'],['month','Mes'],['week','Semana'],['day','Día']])}
   <div class="row" style="margin-bottom:12px"><button class="ib" data-a="move" data-n="-1" aria-label="Anterior">${ic('left')}</button><button class="btn" data-a="toToday">Hoy</button><button class="ib" data-a="move" data-n="1" aria-label="Siguiente">${ic('right')}</button></div>
   <div class="chips sc" role="group" aria-label="Mostrar">${Object.entries(L.AREAS).map(([k,[n]])=>`<button class="chip f" data-a="filter" data-t="${k}" aria-pressed="${!app.S.hide.includes(k)}">${n}</button>`).join('')}</div>${body}`;
},()=>{if(app.cm==='day')drag()});

function month(c,evs){
  const d=pd(c),first=iso(new Date(d.getFullYear(),d.getMonth(),1)),st=monday(first),dim=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),n=Math.ceil((dow(first)+dim)/7)*7;
  let h=DL.map(x=>`<div class="h">${x}</div>`).join('');
  for(let i=0;i<n;i++){const x=addD(st,i),l=L.dayEvents(evs,x),ex=l.some(e=>e.type==='exam'),o=l.filter(e=>e.type!=='exam');
    h+=`<button class="mc${x.slice(0,7)!==c.slice(0,7)?' o':''}${x===today()?' td':''}" data-a="day" data-d="${x}" aria-label="${fmtD(x)}: ${l.length} eventos${ex?', examen':''}"><b>${pd(x).getDate()}</b>${ex?'<i class="ex">Ex.</i>':''}${o.slice(0,ex?2:4).map(e=>`<i style="--c:${color(e)}"></i>`).join('')}</button>`}
  const up=evs.filter(e=>(e.type==='exam'||e.star)&&e.date.startsWith(c.slice(0,7))).sort((a,b)=>a.date.localeCompare(b.date));
  return `<div class="month">${h}</div>${up.length?`<div class="sec"><h2>Fechas importantes</h2></div><section class="card">${up.map(e=>row(e,true)).join('')}</section>`:''}`;
}
function year(y,evs){
  const by={};evs.forEach(e=>{if(e.date.startsWith(y))by[e.date]=Math.max(by[e.date]||0,e.type==='exam'?3:e.star?2:1)});
  return `<div class="year">${MES.map((m,i)=>{const f=`${y}-${pad(i+1)}-01`,k=dow(f),n=new Date(y,i+1,0).getDate();
    return `<button class="ym${f.slice(0,7)===today().slice(0,7)?' now':''}" data-a="month" data-d="${f}" aria-label="${m} de ${y}"><b>${cap(m).slice(0,3)}</b><span>${'<i class="v"></i>'.repeat(k)}${Array.from({length:n},(_,j)=>`<i class="${['','e','s','x'][by[`${y}-${pad(i+1)}-${pad(j+1)}`]||0]}"></i>`).join('')}</span></button>`}).join('')}</div>
   <p class="mut sm" style="display:flex;gap:14px;margin-top:12px;flex-wrap:wrap"><span><i class="dot" style="--c:var(--study)"></i> Examen</span><span><i class="dot" style="--c:var(--gym)"></i> Destacado</span><span><i class="dot" style="--c:var(--mut)"></i> Con eventos</span></p>`;
}
let H0=7;
function dayGrid(d,evs){
  const l=L.dayEvents(evs,d),{n,pos}=L.lanes(l);H0=Math.min(7,...l.map(e=>Math.floor(tm(e.start)/60)));
  const y=m=>(m-H0*60)*PX/60,H=(24-H0)*PX;
  return `<div class="grid"><div>${Array.from({length:24-H0},(_,i)=>`<div class="hr">${pad(H0+i)}:00</div>`).join('')}</div><div class="col" id="col" style="height:${H}px">
   ${l.map(e=>`<button class="bl ${e.type}${e.done?' done':''}" data-a="editEvent" data-id="${esc(e.id)}" style="--c:${color(e)};top:${y(tm(e.start))}px;height:${Math.max(26,Math.min(e.dur*PX/60-3,H-y(tm(e.start))))}px;left:calc(${pos[e.id]*100/n}% + 2px);width:calc(${100/n}% - 4px)"><b>${esc(title(e))}</b>${e.start} – ${end(e)}${e.place?' · '+esc(e.place):''}</button>`).join('')}
   ${d===today()&&nowMin()>=H0*60?`<div class="now" style="top:${y(nowMin())}px"></div>`:''}</div></div>
   <p class="mut sm" style="margin-top:10px">Toca un hueco para añadir. Mantén pulsado un bloque para cambiarle la hora.</p>`;
}
function drag(){
  $('#col').addEventListener('click',e=>{if(e.target.id!=='col')return;const m=Math.floor((H0*60+e.offsetY*60/PX)/30)*30;const b=document.createElement('button');b.dataset.a='newEvent';b.dataset.d=app.cur;b.dataset.s=ts(m);b.hidden=true;document.body.append(b);b.click();b.remove()});
  $$('.bl').forEach(el=>{let t,y0,dm=0,act=false,moved=false;
    const stop=()=>{clearTimeout(t);el.classList.remove('drag');act=false};
    el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('pointerdown',e=>{y0=e.clientY;dm=0;moved=false;const id=e.pointerId;t=setTimeout(()=>{act=true;moved=true;el.classList.add('drag');try{el.setPointerCapture(id)}catch{}},350)});
    el.addEventListener('touchmove',e=>{if(act)e.preventDefault()},{passive:false});
    el.addEventListener('pointermove',e=>{const dy=e.clientY-y0;if(!act){if(Math.abs(dy)>8)clearTimeout(t);return}dm=Math.round(dy/PX*4)*15;el.style.transform=`translateY(${dm*PX/60}px)`});
    el.addEventListener('pointercancel',()=>{stop();el.style.transform=''});
    el.addEventListener('pointerup',()=>{const was=act;stop();el.style.transform='';if(!was||!dm)return;
      const ev=app.S.events.find(x=>x.id===el.dataset.id),s=Math.max(0,Math.min(1425,tm(ev.start)+dm));
      setTimeout(()=>mutate(['events'],()=>{ev.start=ts(s);ev.auto=false},'Movido a las '+ts(s)))});
    el.addEventListener('click',e=>{if(moved){e.stopPropagation();moved=false}});
  });
}
on('a',{
  month:(el,d)=>{app.cur=d.d;app.cm='month';render();scrollTo(0,0)},toToday(){app.cur=today();render()},
  move(el,d){const k=+d.n,x=pd(app.cur);app.cur=app.cm==='year'?`${x.getFullYear()+k}-01-01`:app.cm==='month'?iso(new Date(x.getFullYear(),x.getMonth()+k,1)):addD(app.cur,k*(app.cm==='week'?7:1));render()},
  filter(el,d){const h=app.S.hide;app.S.hide=h.includes(d.t)?h.filter(x=>x!==d.t):[...h,d.t];commit();render()},
  search(){sheet('Buscar','<div class="g"><input data-i="search" type="search" aria-label="Buscar en el calendario" placeholder="Examen, lugar, notas…" autocomplete="off"><div id="res" aria-live="polite"></div></div>')},
});
on('i',{search(el){const q=el.value.trim().toLowerCase();if(!q){$('#res').innerHTML='';return}
  const l=app.S.events.filter(e=>[title(e),L.TYPES[e.type],e.place,e.notes].join(' ').toLowerCase().includes(q)).sort((a,b)=>(b.date>=today())-(a.date>=today())||(a.date+a.start).localeCompare(b.date+b.start)).slice(0,30);
  $('#res').innerHTML=l.map(e=>row(e,true)).join('')||'<p class="mut">No hay resultados.</p>'}});
