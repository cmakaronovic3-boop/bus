// Раздел «Маршруты»: справочник всех маршрутов с полным списком остановок
let LIVE=false,info=false,ifilt='all',iopen=null;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hm=t=>{const r=Math.round(t)%1440;return String(Math.floor(r/60)).padStart(2,'0')+':'+String(r%60).padStart(2,'0')};
const rtype=k=>ROUTES[k].t||'bus';
const dirsOf=r=>r.d?r.d:[{stops:r.stops,T:0,times:[]}];
function setInfo(on){info=on;$('main').style.display=on?'none':'';$('info').style.display=on?'':'none'}
function showInfo(){setInfo(true);document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.dataset.m==='info'));renderInfo()}
function goStop(k,s){setInfo(false);setMode(rtype(k));pick(s);if(busesAt(s).includes(k)){bus=k;renderBus()}}
function dirHtml(r,x,q){
 const S=x.stops,m=[];
 if(r.d){if(x.T)m.push('в пути ≈ '+x.T+' мин');if(x.times.length)m.push('рейсов: '+x.times.length+', первый '+hm(Math.min(...x.times))+', последний '+hm(Math.max(...x.times))+' (с начальной остановки)')}
 else m.push('расписание приблизительное: каждые ≈ '+r.h+' мин, '+hm(r.s)+'–'+hm(r.e));
 return `<div class="dir"><h4>${esc(S[0])} → ${esc(S[S.length-1])}</h4><div class="meta">${m.join(' · ')}</div>`+S.map((s,j)=>`<div class="st" data-s="${esc(s)}"><i>${j+1}</i><span${q&&s.toLowerCase().includes(q)?' style="color:var(--ac)"':''}>${esc(s)}</span></div>`).join('')+'</div>';
}
function renderInfo(){
 const q=$('iq').value.trim().toLowerCase(),all=Object.keys(ROUTES);
 let ks=all.filter(k=>ifilt==='all'||rtype(k)===ifilt);
 if(q)ks=ks.filter(k=>k.toLowerCase().includes(q)||dirsOf(ROUTES[k]).some(x=>x.stops.some(s=>s.toLowerCase().includes(q))));
 ks.sort((a,b)=>(rtype(a)===rtype(b)?0:rtype(a)==='bus'?-1:1)||a.localeCompare(b,'ru',{numeric:true}));
 const nb=all.filter(k=>rtype(k)==='bus').length,nt=all.length-nb;
 let h=`<label>Маршрутов: ${all.length} (автобусов ${nb}, трамваев ${nt})</label>`;
 if(!LIVE)h+='<div class="meta" style="color:#f6ad55">Не удалось загрузить данные — показаны демонстрационные маршруты, они неполные.</div>';
 if(!ks.length)h+='<div class="meta">'+(ifilt==='tram'&&!q&&!nt?'В данных нет трамвайных маршрутов.':'Ничего не найдено.')+'</div>';
 h+=ks.map(k=>{const r=ROUTES[k],D=dirsOf(r),S=D[0].stops,o=iopen===k,tr=rtype(k)==='tram';
  return `<div class="rt${o?' open':''}"><div class="rh" data-k="${esc(k)}"><div class="bd${tr?' tr':''}">${esc(k)}</div><div class="t">${esc(S[0])} — ${esc(S[S.length-1])}<small>${tr?'Трамвай':'Автобус'} · ${S.length} ост.${D.length>1?' · '+D.length+' направл.':''}</small></div><span>${o?'▾':'▸'}</span></div>${o?'<div class="rb">'+D.map(x=>dirHtml(r,x,q)).join('')+'</div>':''}</div>`}).join('');
 $('ilist').innerHTML=h;
 $('ilist').querySelectorAll('.rh').forEach(e=>e.onclick=()=>{iopen=iopen===e.dataset.k?null:e.dataset.k;renderInfo()});
 $('ilist').querySelectorAll('.st').forEach(e=>e.onclick=()=>goStop(iopen,e.dataset.s));
}
function initInfo(){
 document.querySelectorAll('.ft').forEach(f=>f.onclick=()=>{ifilt=f.dataset.f;iopen=null;document.querySelectorAll('.ft').forEach(x=>x.classList.toggle('on',x===f));renderInfo()});
 $('iq').oninput=()=>{iopen=null;renderInfo()};
}
