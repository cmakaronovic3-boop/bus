// Подтягивает реальные расписания и остановки маршрутов Владивостока с ru.busti.me → дополняет www/data.json
const fs=require('fs');
const {cleanNames}=require('../www/clean.js');
const BASE='https://ru.busti.me';
const UA={'User-Agent':'vlad-transport-app (personal project, low rate)'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(u){
  for(let i=0;i<3;i++){
    try{const r=await fetch(u,{headers:UA});if(r.ok)return await r.text();if(r.status===404)return null}catch(e){}
    await sleep(2000);
  }
  return null;
}
const LINK=/\/vladivostok\/((?:vladivostok-)?(?:bus|tram|trolleybus)-[^\/"'#?\s<>]+)\//g;
const tm=s=>{const[h,m]=s.split(':').map(Number);return h*60+m};

function parse(html){
  const title=(html.match(/<title>([^<]*)<\/title>/)||[])[1]||'';
  const m=title.match(/(Автобус|Трамвай|Троллейбус)\s+(\S+)/);
  if(!m||m[1]==='Троллейбус')return null;
  const tram=m[1]==='Трамвай',key=(tram?'Т':'')+m[2].toUpperCase();
  html=html.replace(/Текущее\s+время[\s\S]{0,200}?\d{1,2}:\d{2}/gi,'');
  const a=html.indexOf('Остановки маршрута'),b=html.indexOf('Популярные маршруты');
  if(a<0)return null;
  const T=+((html.match(/Время в пути:\s*(\d+)\s*мин/)||[])[1]||0);
  const s2=html.slice(a,b>a?b:undefined).replace(/<(?!\/?a\b)[^>]*>/g,'\n').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
  const re=/<a\b[^>]*href="[^"]*\/stop\/[^"]*"[^>]*>([\s\S]*?)<\/a>|(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g;
  const groups=[];let g=null,prevEnd=0,x;
  while((x=re.exec(s2))){
    if(x[1]===undefined){
      if(!g||g.stops.length){
        const between=s2.slice(prevEnd,x.index).split('\n').map(t=>t.trim()).filter(t=>t&&!/^(вверх|\d+\s+на маршруте)/i.test(t));
        g={label:between[between.length-1]||'',times:[],stops:[],day:0,prev:-1};groups.push(g);
      }
      let t=tm(x[0])+g.day;
      if(t<g.prev){g.day+=1440;t+=1440}
      g.prev=t;g.times.push(t);
    }else if(g){
      const nm=x[1].split(/<[^>]*>|\n/).map(t=>t.trim()).filter(Boolean)[0];
      if(nm&&g.stops[g.stops.length-1]!==nm&&cleanNames([nm]).length)g.stops.push(nm);
    }
    prevEnd=re.lastIndex;
  }
  const ok=groups.filter(q=>q.times.length&&q.stops.length);
  if(!ok.length)return null;
  const d=ok.map((q,i)=>{
    let label=q.label;
    if(!label&&ok.length===2)label=ok[1-i].stops[ok[1-i].stops.length-1];
    // у трамваев подпись над расписанием — улица/направление, а не остановка: не добавляем её в список
    const stops=!tram&&label&&label!==q.stops[0]&&cleanNames([label]).length?[label,...q.stops]:q.stops;
    return{stops,times:q.times,T:T||Math.round(stops.length*2.5)};
  });
  return{key,route:{t:tram?'tram':'bus',d,stops:[...new Set(d.flatMap(q=>q.stops))],h:15,s:360,e:1380}};
}
module.exports={parse};

if(require.main===module)(async()=>{
  const queue=['bus-15','bus-1','bus-9'],seen=new Set(),routes={};
  for(const p of ['/vladivostok/','/vladivostok/timetable/']){
    const h=await get(BASE+p);if(h)for(const m of h.matchAll(LINK))queue.push(m[1]);
  }
  while(queue.length&&seen.size<500){
    const slug=queue.shift();if(seen.has(slug))continue;seen.add(slug);
    const h=await get(`${BASE}/vladivostok/${slug}/`);await sleep(400);
    if(!h)continue;
    for(const m of h.matchAll(LINK))if(!seen.has(m[1]))queue.push(m[1]);
    const r=parse(h);if(r)routes[r.key]=r.route;
  }
  if(!Object.keys(routes).length)throw new Error('no routes parsed from busti.me');
  let data={routes:{},stops:[],tstops:[]};
  try{data=JSON.parse(fs.readFileSync('www/data.json','utf8'))}catch(e){}
  Object.assign(data.routes,routes);
  fs.writeFileSync('www/data.json',JSON.stringify(data));
  console.log(Object.keys(routes).length+' routes from busti.me, pages visited: '+seen.size);
})().catch(e=>{console.error(e.message);process.exit(1)});
