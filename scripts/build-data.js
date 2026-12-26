const fs=require('fs'),p=require('path').join(__dirname,'../node_modules/');
const W=require(p+'world-countries/dist/countries.json'),topo=require(p+'world-atlas/countries-50m.json');
const extra=['VAT','PSE','TWN','UNK'];
const flags={};
const nlCap={GB:'Londen',FR:'Parijs',AT:'Wenen',CZ:'Praag',PL:'Warschau',PT:'Lissabon',DK:'Kopenhagen',GR:'Athene',BE:'Brussel',RO:'Boekarest',RS:'Belgrado',RU:'Moskou',CN:'Peking',EG:'Cairo',DE:'Berlijn',CH:'Bern',CU:'Havana',SY:'Damascus',LB:'Beiroet',IQ:'Bagdad',SA:'Riyad',IN:'New Delhi',JP:'Tokio',KR:'Seoul',MX:'Mexico-Stad',UA:'Kiev',LT:'Vilnius',BG:'Sofia',SI:'Ljubljana',LU:'Luxemburg',VA:'Vaticaanstad',ID:'Jakarta',TH:'Bangkok',PH:'Manilla',IR:'Teheran',AF:'Kabul',UZ:'Tasjkent',GE:'Tbilisi',AM:'Jerevan',AZ:'Bakoe',ET:'Addis Abeba',SN:'Dakar',MA:'Rabat',DZ:'Algiers',TN:'Tunis',LY:'Tripoli',SD:'Khartoem',SO:'Mogadishu'};
const C=W.filter(c=>c.unMember||extra.includes(c.cca3)).map(c=>{
 const k=c.cca2.toLowerCase();flags[k]=fs.readFileSync(p+'flag-icons/flags/4x3/'+k+'.svg','utf8');
 const nl=c.translations.nld?.common;
 let region=c.region;if(region==='Americas')region=c.subregion==='South America'?'South America':'North America';
 return {k,a3:c.cca3,n3:c.ccn3,name:c.name.common,alias:[...new Set([nl,c.name.official,...c.altSpellings.filter(s=>s.length>3)].filter(Boolean))],cap:c.capital.filter(Boolean),capAlias:nlCap[c.cca2]?[nlCap[c.cca2]]:[],region,ll:[c.latlng[1],c.latlng[0]],borders:c.borders,area:c.area};
});
const fix=(a,o)=>Object.assign(C.find(c=>c.a3===a),o);
fix('UNK',{name:'Kosovo',n3:'XK'});topo.objects.countries.geometries.find(g=>g.properties.name==='Kosovo').id='XK';fix('CZE',{alias:[...C.find(c=>c.a3==='CZE').alias,'Czech Republic']});
for(const [a,x] of [['CIV',['Ivory Coast']],['MMR',['Burma']],['SWZ',['Swaziland']],['MKD',['Macedonia']],['TUR',['Turkey']],['USA',['USA','America','US']],['GBR',['UK','Britain','Great Britain','England','Scotland','Wales']],['COD',['DRC','Congo Kinshasa']],['COG',['Congo Brazzaville','Congo']],['ARE',['UAE']],['CPV',['Cape Verde']],['TLS',['East Timor']],['NLD',['Holland']],['VAT',['Holy See']]]) C.find(c=>c.a3===a).alias.push(...x);
const ids=new Set(topo.objects.countries.geometries.map(g=>g.id));
console.log(C.length,'missing shapes:',C.filter(c=>!ids.has(c.n3)).map(c=>c.name));
console.log(topo.objects.countries.geometries.filter(g=>!g.id).map(g=>g.properties.name));
fs.writeFileSync(require('path').join(__dirname,'../public/data.js'),'window.DATA='+JSON.stringify({C,flags,topo}));
