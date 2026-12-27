// Vérifie des milliers de plateaux tirés au hasard, puis en dessine deux.
(async()=>{const {tirerPlateau}=await import('../../../trois-cristaux/plateau.js');const t0=Date.now(),NB=5000,vus=new Set(),stat={};let max=0;
const faute=(m,p)=>{console.log('FAUTE',m,JSON.stringify(p));process.exit(1)};
for(let k=0;k<NB;k++){const t=Date.now(),p=tirerPlateau();max=Math.max(max,Date.now()-t);const C=p.cases,cle=new Set(C.map(x=>x.c+','+x.l));
 if(cle.size!==C.length)faute('cases superposées',p);
 C.forEach((x,i)=>{for(const j of x.suite){const y=C[j];if(Math.abs(x.c-y.c)+Math.abs(x.l-y.l)!==1)faute('suite non voisine',p);if(!y.avant.includes(i))faute('lien',p)}
  C.forEach((y,j)=>{if(j>i&&Math.abs(x.c-y.c)+Math.abs(x.l-y.l)===1&&!x.suite.includes(j)&&!y.suite.includes(i))faute('chemins collés',p)})});
 const nb=t=>C.filter(x=>x.type===t).length;if(nb('boss')!==3||nb('depart')!==1||nb('stele')<3||nb('coeur')!==1||nb('cle')!==1)faute('contenu',p);
 if(C.some(x=>x.type==='boss'&&x.voie!=='tronc'))faute('boss évitable',p);if(p.courts.length!==2)faute('raccourcis',p);
 for(const t of ['stele','pics','coffre','ressort','piece','pont'])stat[t]=(stat[t]||0)+nb(t)/NB;stat.boucle=(stat.boucle||0)+p.n/NB;vus.add([...cle].slice(0,p.n).join(' '))}
console.log(NB,'plateaux valides,',vus.size,'tracés différents, max',max,'ms, moyenne',((Date.now()-t0)/NB).toFixed(2),'ms');console.log(Object.entries(stat).map(([k,v])=>k+' '+v.toFixed(1)).join(', '));
for(let k=0;k<2;k++){const p=tirerPlateau(),g=Array.from({length:9},()=>Array(7).fill('  .'));p.cases.forEach((x,i)=>{g[x.l][x.c]=String(i).padStart(2)+({depart:'D',boss:'B',stele:'?',pics:'^',coffre:'C',coeur:'H',cle:'k',ressort:'r',pont:'=',piece:'o'})[x.type]});console.log(g.map(r=>r.join(' ')).join('\n')+'\n')}})()
