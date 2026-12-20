// Скачивает остановки и маршруты автобусов и трамваев Владивостока из OpenStreetMap (Overpass) в www/data.json
const fs=require('fs');
const B='(42.95,131.75,43.35,132.10)';
const Q=`[out:json][timeout:180];
relation["route"~"^(bus|tram)$"]${B}->.r;
.r out body;
node(r.r);out body qt;
node["highway"="bus_stop"]["name"]${B};out body qt;
node["railway"="tram_stop"]["name"]${B};out body qt;`;
const EP=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function get(){
  for(let i=0;i<12;i++){
    const ep=EP[i%EP.length];
    try{
      const r=await fetch(ep,{method:'POST',body:'data='+encodeURIComponent(Q),headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'vlad-bus-app'}});
      if(r.ok)return await r.json();
      console.log(ep,r.status);
    }catch(e){console.log(ep,e.message)}
    await new Promise(r=>setTimeout(r,5000+i*2000));
  }
  throw new Error('overpass failed');
}
const inb=n=>n&&n.lat>42.95&&n.lat<43.35&&n.lon>131.75&&n.lon<132.10;
(async()=>{
  const d=await get(),nodes={},rels=[];
  for(const e of d.elements){if(e.type==='node')nodes[e.id]=e;else if(e.type==='relation')rels.push(e)}
  const routes={};
  for(const r of rels){
    const t=r.tags||{},ref=t.ref;if(!ref)continue;
    const tram=t.route==='tram',key=(tram?'Т':'')+ref;
    const st=[];
    for(const m of r.members||[]){
      if(m.type!=='node'||!/stop|platform/.test(m.role))continue;
      const n=nodes[m.ref];
      if(!inb(n)||!n.tags||!n.tags.name)continue;
      const nm=n.tags.name.trim();
      if(st[st.length-1]!==nm)st.push(nm);
    }
    if(st.length<2)continue;
    if(!routes[key]||routes[key].stops.length<st.length)
      routes[key]={h:Math.min(60,parseInt(t.interval)||(tram?15:12)),s:360,e:1380,stops:st,t:tram?'tram':'bus'};
  }
  const names=f=>[...new Set(Object.values(nodes).filter(n=>inb(n)&&n.tags&&n.tags.name&&f(n.tags)).map(n=>n.tags.name.trim()))];
  const stops=names(g=>g.highway==='bus_stop'),tstops=names(g=>g.railway==='tram_stop');
  if(!Object.keys(routes).length)throw new Error('no routes found');
  fs.writeFileSync('www/data.json',JSON.stringify({routes,stops,tstops}));
  console.log(Object.keys(routes).length+' routes, '+stops.length+' stops');
})().catch(e=>{console.error(e.message);process.exit(1)});
