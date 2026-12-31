// Guardado en el propio dispositivo. Nada sale de aquí.
const DB='planner-2027',ST='kv';let dbp;
function open(){
  return dbp||=new Promise((ok,no)=>{const q=indexedDB.open(DB,1);
    q.onupgradeneeded=()=>q.result.createObjectStore(ST);
    q.onsuccess=()=>{const d=q.result;d.onversionchange=()=>d.close();d.onclose=()=>{dbp=null};ok(d)};
    q.onerror=()=>{dbp=null;no(q.error)};q.onblocked=()=>no(new Error('bloqueado'))});
}
async function run(mode,fn){
  const go=async()=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction(ST,mode),r=fn(t.objectStore(ST));
    t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error||new Error('no se pudo guardar'))})};
  try{return await go()}catch(e){if(e?.name!=='InvalidStateError')throw e;dbp=null;return go()} // iOS puede cerrar la base en segundo plano
}
export const read=k=>run('readonly',s=>s.get(k));
export const write=(k,v)=>run('readwrite',s=>s.put(v,k));
let busy=null,next=null;
// Guarda siempre la última versión, una escritura detrás de otra.
export function save(S){
  next=structuredClone(S);
  return busy||=(async()=>{try{while(next){const v=next;next=null;await write('state',v)}}finally{busy=null}})();
}
