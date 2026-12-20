// Общая чистка данных маршрутов (работает и в приложении, и в scripts/clean-data.js)
(function(root){
const M={A:'А',B:'В',C:'С',D:'Д',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х',Y:'У'};
// единый номер: верхний регистр, без пробелов, латиница → кириллица (31K и 31К — один маршрут)
const nk=s=>String(s).toUpperCase().replace(/\s/g,'').replace(/[ABCDEHKMOPTXY]/g,c=>M[c]);
// мусор вместо остановки: «Текущее время в населённом пункте», голое время и т.п. (ё и е)
const junk=s=>{const t=String(s).toLowerCase().replace(/ё/g,'е');return /текущее\s+время|в\s+населенн\w*\s+пункт|^\d{1,2}:\d{2}$/.test(t)};
const cleanNames=a=>(a||[]).map(n=>String(n==null?'':n).replace(/\s+/g,' ').trim()).filter(n=>n&&!junk(n)).filter((n,i,r)=>n!==r[i-1]);
function cleanRoutes(routes){
  const out={};
  for(const[k,v0]of Object.entries(routes||{})){
    const v={...v0};
    if(v.d){
      // чистим остановки; одинаковые направления (дубли расписаний) оставляем один раз — тот, где больше рейсов
      const seen=new Map();
      for(const q of v.d){
        const stops=cleanNames(q.stops);
        if(stops.length<2)continue;
        const sig=stops.join('|'),x={...q,stops};
        const p=seen.get(sig);
        if(!p||(x.times||[]).length>(p.times||[]).length)seen.set(sig,x);
      }
      v.d=[...seen.values()];
      if(!v.d.length)continue;
      v.stops=[...new Set(v.d.flatMap(q=>q.stops))];
    }else{
      v.stops=cleanNames(v.stops);
      if(v.stops.length<2)continue;
    }
    const n=nk(k),p=out[n];
    const score=r=>(r.d?1e6:0)+r.stops.length+(r.d?r.d.reduce((s,q)=>s+(q.times||[]).length,0):0);
    if(!p||score(v)>score(p))out[n]=v;
  }
  return out;
}
const api={nk,junk,cleanNames,cleanRoutes};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CLEAN=api;
})(this);
