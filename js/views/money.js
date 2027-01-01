import {app,view,on,mutate,commit,render,sheet,closeSheet,ic,head,seg,bar,opts,saveRow,formErr,toast,$,$$} from '../app.js';
import * as L from '../logic.js';import {CATS} from '../state.js';import {monthNav} from './gym.js';
import {esc,today,nowMin,ts,fmtD,fmtS,MES,cap,eur,uid,num,r2,iso,addD} from '../util.js';
const acc=id=>app.S.money.accs.find(a=>a.id===id),PER=[['week','Esta semana'],['month','Este mes'],['prev','Mes anterior'],['all','Todo']];
view('money',()=>head('Dinero',`<button class="ib" data-a="newTx" aria-label="Añadir movimiento">${ic('plus')}</button>`)+seg('mt',[['tx','Movimientos'],['sum','Resumen'],['accs','Cuentas'],['months','Meses']])+({tx:list,sum,accs,months})[app.mt]());
const icon=x=>x.type==='t'?'⇄':(CATS[x.type].find(c=>c[0]===x.cat)||[,'•'])[1];
function list(){
  const M=app.S.money,t=today(),A=M.acc,s=L.moneySummary(M,A,L.periodRange(M.period,t)),bal=A?L.balance(M,acc(A)):L.total(M);let last='',h='';
  [...s.tx].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).forEach(x=>{
    if(x.date!==last){h+=`${last?'</section>':''}<p class="mut sm" style="margin:18px 4px 8px">${x.date===t?'Hoy':x.date===addD(t,-1)?'Ayer':cap(fmtD(x.date))}</p><section class="card" style="padding:4px 14px">`;last=x.date}
    const plus=x.type==='i'||(x.type==='t'&&A===x.to),sg=x.type==='t'&&!A?'':plus?'+':'−';
    h+=`<button class="tx" data-a="editTx" data-id="${esc(x.id)}"><span class="ic" aria-hidden="true">${icon(x)}</span><span class="m"><h3>${esc(x.note||x.cat)}</h3><span class="mut sm">${x.time} · ${esc(acc(x.acc).name)}${x.to?' → '+esc(acc(x.to).name):''}</span></span><b class="num nw ${sg==='+'?'pos':sg?'neg':''}">${sg}${eur(x.amount)}</b></button>`});
  return `<div class="g2" style="margin-bottom:10px"><select data-c="mAcc" aria-label="Cuenta" style="background-color:var(--card)">${opts([['','Todas las cuentas'],...M.accs.map(a=>[a.id,a.name])],A)}</select><select data-c="mPer" aria-label="Periodo" style="background-color:var(--card)">${opts(PER,M.period)}</select></div>
   <section class="card" style="background:var(--money-bg)"><p class="mut sm">Gastado</p><p class="big num" style="font-size:42px">${eur(s.out)}</p><div class="row sm" style="margin-top:12px"><span class="mut">Entradas <b class="num nw" style="color:var(--ink)">${eur(s.inn)}</b></span><span class="mut">Saldo actual <b class="num nw" style="color:var(--ink)">${eur(bal)}</b></span></div></section>
   ${h?h+'</section>':`<div class="empty" style="margin-top:12px">No hay movimientos en este periodo.<button class="btn" data-a="newTx">Añadir el primero</button></div>`}`;
}
on('c',{mAcc(el){app.S.money.acc=el.value;commit();render()},mPer(el){app.S.money.period=el.value;commit();render()}});
function sum(){
  const c=L.byCat(L.monthTx(app.S.money,app.mm)),t=r2(c.reduce((a,x)=>a+x[1],0));
  return monthNav('mm',app.mm)+(t?`<section class="card g" style="gap:16px"><div><p class="mut sm">Gastado, todas las cuentas</p><p class="big num">${eur(t)}</p></div>${c.map(([n,v])=>`<div class="g" style="gap:6px"><p class="row"><span>${esc(n)}</span><span class="num nw"><b>${eur(v)}</b> <span class="mut sm">${Math.round(v/t*100)} %</span></span></p>${bar(v/c[0][1],'var(--money)')}</div>`).join('')}</section>`:'<div class="empty">No hay gastos este mes.</div>');
}
function accs(){
  const M=app.S.money,r=M.rec;
  return `<div class="g"><section class="card" style="background:var(--money-bg)"><p class="mut sm">Total</p><p class="big num" style="font-size:42px">${eur(L.total(M))}</p></section>
   <section class="card" style="padding:4px 14px">${M.accs.map(a=>{const b=L.balance(M,a),n=M.tx.filter(x=>x.acc===a.id||x.to===a.id).length;return `<button class="tx" data-a="editAcc" data-id="${esc(a.id)}"><span class="m"><h3>${esc(a.name)}</h3><span class="mut sm">${n} ${n===1?'movimiento':'movimientos'}</span></span><b class="num nw ${b<0?'neg':''}">${eur(b)}</b></button>`}).join('')}</section>
   <button class="card row" data-a="editRec"><span><h3>Traspaso mensual</h3><span class="mut sm">${r?.on?`${esc(acc(r.from).name)} → ${esc(acc(r.to).name)}`:'Sin configurar'}</span></span><b class="num nw">${r?.on?eur(r.amount):'Añadir'}</b></button>
   <section class="card" style="padding:14px"><div class="row"><h3>Gastos fijos</h3>${M.fix.length?`<span class="mut sm num">${eur(r2(M.fix.reduce((s,f)=>s+f.amount,0)))} al mes</span>`:''}</div>${[...M.fix].sort((a,b)=>a.day-b.day).map(f=>`<button class="tx" data-a="editFix" data-id="${esc(f.id)}"><span class="ic" aria-hidden="true">${icon({type:'g',cat:f.cat})}</span><span class="m"><h3>${esc(f.name)}</h3><span class="mut sm">${fmtS(L.nextFix(f,today()))} · ${esc(acc(f.acc).name)}</span></span><b class="num nw">${eur(f.amount)}</b></button>`).join('')}${M.fix.length?'':'<p class="mut sm" style="margin:4px 0 10px">Gimnasio, suscripciones… Se apuntan solos cada mes.</p>'}<button class="btn full" style="margin-top:8px" data-a="editFix">Añadir gasto fijo</button></section>
   <button class="btn full" data-a="editAcc">Añadir cuenta</button></div>`;
}
function months(){
  const M=app.S.money,[y,m]=today().split('-').map(Number),R=Array.from({length:12},(_,k)=>{const ym=iso(new Date(y,m-1-k,1)).slice(0,7),x=L.monthTx(M,ym);return{ym,g:L.sumT(x,'g'),i:L.sumT(x,'i')}}).filter((r,k)=>!k||r.g||r.i),mx=Math.max(1,...R.flatMap(r=>[r.g,r.i]));
  return `<div class="g">${R.map(r=>`<section class="card g"><div class="row"><h2>${cap(MES[+r.ym.slice(5)-1])} ${r.ym.slice(0,4)}</h2><b class="num nw ${r.i-r.g<0?'neg':'pos'}">${r.i-r.g>0?'+':''}${eur(r.i-r.g)}</b></div><p class="row sm"><span class="mut">Gastos</span><b class="num">${eur(r.g)}</b></p>${bar(r.g/mx,'var(--neg)')}<p class="row sm"><span class="mut">Ingresos</span><b class="num">${eur(r.i)}</b></p>${bar(r.i/mx,'var(--pos)')}</section>`).join('')}</div>`;
}
/* Movimiento */
let amt='0',cur=null;
const show=()=>{const[a,b]=amt.split('.');$('.amt').textContent=a.replace(/\B(?=(\d{3})+$)/g,'.')+(b===undefined?'':','+b)+' €'};
export function txForm(x){
  const M=app.S.money;cur=x?{...x}:{type:'g'};amt=x?String(x.amount):'0';const now=ts(nowMin());
  sheet(x?'Editar movimiento':'Nuevo movimiento',`<form class="g" data-f="tx" style="gap:10px"><div class="seg" style="margin:0;background:var(--bg)">${[['g','Gasto'],['i','Ingreso'],['t','Traspaso']].map(([k,n])=>`<button type="button" data-a="txType" data-t="${k}" aria-pressed="${cur.type===k}">${n}</button>`).join('')}</div>
   <p class="amt num" aria-live="polite" aria-label="Importe"></p><div class="g2" id="txf"></div>
   <div class="g2"><label class="f">Fecha<input type="date" name="date" value="${x?.date||today()}" required></label><label class="f">Nota<input name="note" maxlength="60" value="${esc(x?.note)}" autocomplete="off"></label></div><input type="hidden" name="time" value="${x?.time||now}">
   <div class="pad">${[1,2,3,4,5,6,7,8,9,',',0,'⌫'].map(k=>`<button type="button" data-a="key" data-t="${k}" aria-label="${k==='⌫'?'Borrar cifra':k===','?'Coma':k}">${k}</button>`).join('')}</div>${saveRow(x&&['delTx',x.id])}</form>`);
  fields();show();
}
function fields(){const M=app.S.money,A=M.accs.map(a=>[a.id,a.name]),a=cur.acc||M.acc||A[0][0];
  $('#txf').innerHTML=cur.type==='t'?`<label class="f">Desde<select name="acc">${opts(A,a)}</select></label><label class="f">Hacia<select name="to">${opts(A,cur.to||A.find(x=>x[0]!==a)?.[0])}</select></label>`
   :`<label class="f">Categoría<select name="cat">${opts([...CATS[cur.type].map(c=>[c[0],c[0]]),...(cur.cat&&cur.cat!=='Traspaso'&&!CATS[cur.type].some(c=>c[0]===cur.cat)&&cur.id?[[cur.cat,cur.cat]]:[])],cur.cat)}</select></label><label class="f">Cuenta<select name="acc">${opts(A,a)}</select></label>`}
on('a',{newTx:()=>txForm(),editTx:(el,d)=>txForm(app.S.money.tx.find(x=>x.id===d.id)),
  txType(el,d){cur.acc=$('[name=acc]').value;cur.type=d.t;$$('[data-a=txType]').forEach(b=>b.setAttribute('aria-pressed',b===el));fields()},
  key(el,d){const k=d.t;if(k==='⌫')amt=amt.length>1?amt.slice(0,-1):'0';else if(k===','){if(!amt.includes('.'))amt+='.'}else{if((amt.split('.')[1]||'').length>=2||amt.replace('.','').length>8)return;amt=amt==='0'?k:amt+k}show()},
  delTx(el,d){closeSheet();mutate(['money'],S=>S.money.tx=S.money.tx.filter(x=>x.id!==d.id),'Movimiento eliminado')}});
on('f',{tx(f){const v=Object.fromEntries(new FormData(f)),a=r2(parseFloat(amt));if(!(a>0))return formErr(f,'Escribe el importe con el teclado.');if(!v.date)return formErr(f,'Elige la fecha.');if(cur.type==='t'&&v.acc===v.to)return formErr(f,'Elige dos cuentas distintas.');
  const o={id:cur.id||uid(),type:cur.type,amount:a,cat:cur.type==='t'?'Traspaso':v.cat,acc:v.acc,note:v.note.trim(),date:v.date,time:v.time,...(cur.type==='t'?{to:v.to}:{})};closeSheet();
  const M=app.S.money,hid=M.acc&&M.acc!==o.acc&&M.acc!==o.to;mutate(['money'],S=>{const i=S.money.tx.findIndex(x=>x.id===o.id);if(i<0)S.money.tx.push(o);else S.money.tx[i]=o},hid?`Guardado en ${acc(o.acc).name}`:'Movimiento guardado')}});
/* Cuentas */
on('a',{editAcc(el,d){const a=acc(d.id);sheet(a?'Editar cuenta':'Nueva cuenta',`<form class="g" data-f="acc" data-id="${a?esc(a.id):''}"><label class="f">Nombre<input name="name" maxlength="24" value="${esc(a?.name)}" autocomplete="off"></label><label class="f">${a?'Saldo actual':'Saldo inicial'}<input name="bal" inputmode="decimal" value="${a?String(L.balance(app.S.money,a)).replace('.',','):'0'}">${a?'<small>Si lo cambias, se ajusta el saldo de partida. Tus movimientos no cambian.</small>':''}</label>${saveRow(a&&['delAcc',a.id])}</form>`)},
  delAcc(el,d){const M=app.S.money,f=$('#sheet form');if(M.accs.length<2)return formErr(f,'Tiene que quedar al menos una cuenta.');if(M.tx.some(x=>x.acc===d.id||x.to===d.id))return formErr(f,'Tiene movimientos y no se puede eliminar.');if(M.rec&&(M.rec.from===d.id||M.rec.to===d.id))return formErr(f,'La usa el traspaso mensual. Cámbialo primero.');if(M.fix.some(x=>x.acc===d.id))return formErr(f,'La usa un gasto fijo. Cámbialo primero.');
    closeSheet();mutate(['money'],S=>{S.money.accs=S.money.accs.filter(a=>a.id!==d.id);if(S.money.acc===d.id)S.money.acc=''},'Cuenta eliminada')},
  editRec(){const M=app.S.money,r=M.rec;if(M.accs.length<2)return toast('Necesitas al menos dos cuentas.');const A=M.accs.map(a=>[a.id,a.name]);sheet('Traspaso mensual',`<form class="g" data-f="rec"><p class="mut sm">El día 1 de cada mes pasa este importe de una cuenta a otra.</p><div class="g2"><label class="f">Desde<select name="from">${opts(A,r?.from||A[0][0])}</select></label><label class="f">Hacia<select name="to">${opts(A,r?.to||A[1][0])}</select></label></div><label class="f">Importe (€)<input name="amount" inputmode="decimal" value="${r?String(r.amount).replace('.',','):''}"></label>${saveRow(r?.on&&['offRec',''])}</form>`)},
  offRec(){closeSheet();mutate(['money'],S=>S.money.rec.on=false,'Traspaso mensual desactivado')}});
on('f',{acc(f,d){const v=new FormData(f),name=v.get('name').trim(),b=num(v.get('bal')),M=app.S.money;if(!name)return formErr(f,'Escribe el nombre.');if(b==null)return formErr(f,'Escribe el saldo con números.');if(M.accs.some(a=>a.id!==d.id&&a.name.toLowerCase()===name.toLowerCase()))return formErr(f,'Ya tienes una cuenta con ese nombre.');closeSheet();
    mutate(['money'],S=>{if(!d.id)return S.money.accs.push({id:uid(),name,initial:r2(b)});const a=acc(d.id);a.name=name;a.initial=r2(a.initial+b-L.balance(S.money,a))},'Cuenta guardada')},
  rec(f){const v=Object.fromEntries(new FormData(f)),a=num(v.amount);if(a==null||a<=0)return formErr(f,'Escribe un importe mayor que cero.');if(v.from===v.to)return formErr(f,'Elige dos cuentas distintas.');closeSheet();
    mutate(['money'],S=>{const o=S.money.rec,ym=today().slice(0,7);S.money.rec={from:v.from,to:v.to,amount:r2(a),on:true,start:o?.on?o.start:ym,done:o?.done||[]};L.applyRec(S.money,today())},'Traspaso mensual guardado')}});
/* Gastos fijos */
on('a',{editFix(el,d){const M=app.S.money,x=M.fix.find(f=>f.id===d.id);
  sheet(x?'Editar gasto fijo':'Nuevo gasto fijo',`<form class="g" data-f="fix" data-id="${x?esc(x.id):''}"><p class="mut sm">Se apunta solo cada mes, el día que elijas.</p><label class="f">Nombre<input name="name" maxlength="40" value="${esc(x?.name)}" autocomplete="off"></label>
   <div class="g2"><label class="f">Importe (€)<input name="amount" inputmode="decimal" value="${x?String(x.amount).replace('.',','):''}"></label><label class="f">Día del mes<input name="day" inputmode="numeric" maxlength="2" value="${x?.day||''}"></label></div>
   <div class="g2"><label class="f">Categoría<select name="cat">${opts(CATS.g.map(c=>[c[0],c[0]]),x?.cat||'Suscripciones')}</select></label><label class="f">Cuenta<select name="acc">${opts(M.accs.map(a=>[a.id,a.name]),x?.acc||M.accs[0].id)}</select></label></div>${saveRow(x&&['delFix',x.id])}</form>`)},
  delFix(el,d){closeSheet();mutate(['money'],S=>S.money.fix=S.money.fix.filter(f=>f.id!==d.id),'Gasto fijo eliminado')}});
on('f',{fix(f,d){const v=Object.fromEntries(new FormData(f)),a=num(v.amount),day=Number(v.day),name=v.name.trim();if(!name)return formErr(f,'Escribe el nombre.');if(a==null||a<=0)return formErr(f,'Escribe un importe mayor que cero.');if(!Number.isInteger(day)||day<1||day>31)return formErr(f,'Escribe un día del 1 al 31.');closeSheet();
  mutate(['money'],S=>{const o=S.money.fix.find(x=>x.id===d.id),n={name,amount:r2(a),day,cat:v.cat,acc:v.acc};if(o)Object.assign(o,n,o.day===day?{}:{start:L.fixStart(day,today())});else S.money.fix.push({id:uid(),...n,start:L.fixStart(day,today()),done:[]});L.applyFix(S.money,today())},'Gasto fijo guardado')}});
