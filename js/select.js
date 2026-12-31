// Sustituye el desplegable del sistema por uno redondeado. El <select> original sigue ahí, oculto, y guarda el valor.
const OK='showPopover'in HTMLElement.prototype;let menu=null,cur=null,shut={btn:null,at:0};
const el=(t,p)=>Object.assign(document.createElement(t),p);
const close=()=>{try{menu?.hidePopover()}catch{}};
export const menuOpen=()=>!!menu;
function enhance(s){
  const lab=s.closest('label'),name=s.getAttribute('aria-label')||lab?.firstChild?.textContent?.trim()||'',b=el('button',{type:'button',className:'pick'}),t=el('span',{});
  const paint=()=>{t.textContent=s.selectedOptions[0]?.textContent||'';b.setAttribute('aria-label',`${name}: ${t.textContent}`)};
  b.style.cssText=s.style.cssText;b.append(t);b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
  s.dataset.pick='1';s.hidden=true;s.after(b);s.addEventListener('change',paint);paint();
  b.addEventListener('click',e=>{e.preventDefault();if(shut.btn===b&&Date.now()-shut.at<350){shut.btn=null;return}open(s,b,name)});
  b.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();open(s,b,name)}});
}
function open(s,b,name){
  close();const m=el('div',{className:'menu',popover:'auto'});m.setAttribute('role','listbox');m.setAttribute('aria-label',name);
  [...s.options].forEach((o,i)=>{const x=el('button',{type:'button',textContent:o.textContent});x.setAttribute('role','option');x.setAttribute('aria-selected',String(i===s.selectedIndex));
    x.addEventListener('click',()=>{const changed=s.selectedIndex!==i;s.selectedIndex=i;close();b.focus({preventScroll:true});if(changed)s.dispatchEvent(new Event('change',{bubbles:true}))});m.append(x)});
  m.addEventListener('keydown',e=>{const l=[...m.children],i=l.indexOf(document.activeElement),n={ArrowDown:Math.min(i+1,l.length-1),ArrowUp:Math.max(i-1,0),Home:0,End:l.length-1}[e.key];
    if(n!=null){e.preventDefault();l[n].focus()}else if(e.key==='Tab')close()});
  m.addEventListener('beforetoggle',e=>{if(e.newState==='closed'){shut={btn:b,at:Date.now()};b.setAttribute('aria-expanded','false');if(menu===m)menu=cur=null;setTimeout(()=>m.remove())}});
  (s.closest('dialog')||document.body).append(m);m.showPopover();menu=m;cur=s;b.setAttribute('aria-expanded','true');
  // Debajo del campo; si no cabe, encima
  const r=b.getBoundingClientRect(),H=innerHeight,below=H-r.bottom-18,above=r.top-18,up=below<Math.min(m.scrollHeight,230)&&above>below,w=Math.min(Math.max(r.width,190),innerWidth-24);
  m.style.width=w+'px';m.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';m.style.maxHeight=Math.min(340,up?above:below)+'px';
  if(up)m.style.bottom=H-r.top+6+'px';else m.style.top=r.bottom+6+'px';
  const on=m.children[s.selectedIndex];if(on){on.focus({preventScroll:true});m.scrollTop=on.offsetTop-m.clientHeight/2+on.offsetHeight/2}
}
export function initSelects(){
  if(!OK)return;const scan=()=>{document.querySelectorAll('select:not([data-pick])').forEach(enhance);if(cur&&!cur.isConnected)close()};
  new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan();
  addEventListener('scroll',e=>{if(menu&&e.target!==menu)close()},true);addEventListener('resize',close);
}
