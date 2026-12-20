// Чистка www/data.json: единые номера маршрутов (латиница → кириллица), без дублей и мусорных остановок
const fs=require('fs');
const M={A:'А',B:'В',C:'С',D:'Д',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х',Y:'У'};
const nk=s=>s.toUpperCase().replace(/\s/g,'').replace(/[ABCDEHKMOPTXY]/g,c=>M[c]);
const bad=/текущее время|населенном пункте/i;
const clean=a=>a.filter(n=>n&&!bad.test(n)).filter((n,i,r)=>n!==r[i-1]);
let d;try{d=JSON.parse(fs.readFileSync('www/data.json','utf8'))}catch(e){process.exit(0)}
const out={};
for(const[k,v]of Object.entries(d.routes||{})){
  if(v.d){
    v.d=v.d.map(q=>({...q,stops:clean(q.stops)})).filter(q=>q.stops.length>1);
    if(!v.d.length)continue;
    v.stops=[...new Set(v.d.flatMap(q=>q.stops))];
  }else{
    v.stops=clean(v.stops);
    if(v.stops.length<2)continue;
  }
  const n=nk(k);
  if(!out[n]||(v.d&&!out[n].d))out[n]=v;
}
d.routes=out;
fs.writeFileSync('www/data.json',JSON.stringify(d));
console.log(Object.keys(out).length+' routes after cleanup');
