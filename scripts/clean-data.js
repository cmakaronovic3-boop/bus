// Чистка www/data.json: единые номера маршрутов, без дублей и мусорных остановок («Текущее время в населённом пункте»)
const fs=require('fs');
const {cleanRoutes,cleanNames}=require('../www/clean.js');
let d;try{d=JSON.parse(fs.readFileSync('www/data.json','utf8'))}catch(e){process.exit(0)}
d.routes=cleanRoutes(d.routes);
d.stops=[...new Set(cleanNames(d.stops))];
d.tstops=[...new Set(cleanNames(d.tstops))];
fs.writeFileSync('www/data.json',JSON.stringify(d));
console.log(Object.keys(d.routes).length+' routes after cleanup');
