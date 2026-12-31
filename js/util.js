export const pad=n=>String(n).padStart(2,'0');
export const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
export const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
export const diffD=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
export const tm=s=>{const[h,m]=s.split(':').map(Number);return h*60+m};
export const ts=m=>pad(Math.floor(m/60)%24)+':'+pad(m%60);
export const dow=s=>(pd(s).getDay()+6)%7; // 0 = lunes
export const monday=s=>addD(s,-dow(s));
export const today=()=>iso(new Date());
export const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const DIA=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
export const DL='LMXJVSD'.split('');
export const DIAL=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
export const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
export const fmtD=s=>`${DIAL[dow(s)]}, ${pd(s).getDate()} de ${MES[pd(s).getMonth()]}`;
export const fmtS=s=>`${pd(s).getDate()} ${MES[pd(s).getMonth()].slice(0,3)}`;
export const hrs=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?(r?`${h} h ${r} min`:`${h} h`):`${r} min`};
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
// Acepta coma o punto decimal. Devuelve null si no es un número.
export const num=v=>{const s=String(v??'').trim().replace(',','.');if(!/^-?\d*\.?\d+$|^-?\d+\.$/.test(s))return null;return Number(s)};
export const nf=(n,d=1)=>n.toLocaleString('es-ES',{maximumFractionDigits:d});
export const eur=n=>{const v=Math.abs(r2(n)),[a,b]=v.toFixed(2).split('.');return (r2(n)<0?'−':'')+a.replace(/\B(?=(\d{3})+$)/g,'.')+','+b+' €'};
