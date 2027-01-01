import {app,$,render,commit,applyTheme} from './app.js';
import {read} from './store.js';import {blank,normalize} from './state.js';import {applyAuto} from './logic.js';import {today,esc} from './util.js';
import './views/today.js';import './views/calendar.js';import {tick,beep} from './views/study.js';import {restTick} from './views/gym.js';import './views/money.js';import './views/settings.js';
import {initSelects,menuOpen} from './select.js';
initSelects();
addEventListener('keydown',e=>{if(e.key==='Tab')document.documentElement.dataset.kb=''},true);addEventListener('pointerdown',()=>{delete document.documentElement.dataset.kb},true);
let last=today();
const busy=()=>menuOpen()||$('dialog[open]')||document.activeElement?.matches('input,textarea')||$('.bl.drag');
function wake(){
  if(!app.S)return;const t=today();if(applyAuto(app.S.money,t))commit();
  if(t!==last){if(app.cur===last)app.cur=t;if(app.gm===last.slice(0,7))app.gm=t.slice(0,7);if(app.mm===last.slice(0,7))app.mm=t.slice(0,7);last=t}
  if(!busy()){const y=scrollY;render();scrollTo(0,y)}
}
(async()=>{
  try{const raw=await read('state');app.S=raw?normalize(raw):blank()}
  catch(e){ // No se escribe nada encima si los datos no se han podido leer
    $('#view').innerHTML=`<h1>No se pueden abrir tus datos</h1><p style="margin:12px 0">Siguen guardados y no se ha cambiado nada. Cierra la app del todo y ábrela otra vez.</p><p class="mut sm">${esc(e?.message)}</p>`;return}
  applyTheme();if(applyAuto(app.S.money,today()))commit();render();
  navigator.storage?.persist?.().catch(()=>{});
  setInterval(()=>{tick();restTick(()=>beep())},1000);restTick();
  setInterval(()=>{if(today()!==last)wake()},30000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake()});
})();
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});
