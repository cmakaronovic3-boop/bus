// Рисует иконку приложения (автобус/трамвай) без зависимостей → assets/*.png
const zlib=require('zlib'),fs=require('fs'),N=1024;
const T=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;T[n]=c>>>0}
const crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^(c>>>8);return ~c>>>0};
const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
function png(file,fn){
  const W=N*4+1,raw=Buffer.alloc(W*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=fn(x,y),o=y*W+1+x*4;raw[o]=c[0];raw[o+1]=c[1];raw[o+2]=c[2];raw[o+3]=c[3]}
  const h=Buffer.alloc(13);h.writeUInt32BE(N,0);h.writeUInt32BE(N,4);h[8]=8;h[9]=6;
  fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
const rr=(x,y,cx,cy,w,h,r)=>{const dx=Math.abs(x-cx)-w+r,dy=Math.abs(y-cy)-h+r;return Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-r};
const ci=(x,y,cx,cy,r)=>Math.hypot(x-cx,y-cy)-r;
function dist(x,y){
  let d=rr(x,y,512,500,250,220,90);
  d=Math.max(d,-ci(x,y,350,745,74),-ci(x,y,674,745,74));
  d=Math.min(d,ci(x,y,350,745,55),ci(x,y,674,745,55),rr(x,y,512,262,7,45,3),rr(x,y,512,215,75,8,4));
  d=Math.max(d,-rr(x,y,512,400,205,72,30),-ci(x,y,365,600,30),-ci(x,y,659,600,30));
  return d;
}
const cov=d=>Math.max(0,Math.min(1,.5-d));
const col=(x,y)=>{const t=Math.max(0,Math.min(1,(x+y-500)/900));return[79+(99-79)*t,209+(179-209)*t,197+(237-197)*t]};
fs.mkdirSync('assets',{recursive:true});
png('assets/icon-foreground.png',(x,y)=>{const c=col(x,y);return[c[0],c[1],c[2],Math.round(255*cov(dist(x,y)))]});
png('assets/icon-background.png',()=>[0,0,0,255]);
png('assets/icon-only.png',(x,y)=>{const c=col(x,y),a=cov(dist(x,y));return[c[0]*a,c[1]*a,c[2]*a,255]});
console.log('icons ok');
