// Simulation rapide des règles, sans affichage, pour régler la difficulté : node equilibre.cjs
// Les monstres et les niveaux viennent de mondes.js ; les tours et les reliques reprennent jeu.js, à tenir à jour.
// Usage : node equilibre.cjs [parties par cas]
const d=()=>1+Math.floor(Math.random()*6),NB=+process.argv[2]||1500;let tirer,mondes;
const RELIQUES=['epee','ecu','coeur','cape','sablier','griffe','fiole','bottes','plume','loupe','rossignol','bourse']; // du plus au moins utile
function partie(H,niv,coeurs,max,q,court){
  const M=Object.fromEntries(Object.keys(mondes.MONSTRES).map(e=>{const f=mondes.ficheMonstre(e,niv);return[e,{a:f.armure,t:f.attaque,v:f.vie,p:H===5?0:f.pas,soin:f.soin,braise:f.braise}]})),B=niv.bande,rq=new Set(),a_=x=>rq.has(x);
  const choisir=()=>{const l=RELIQUES.filter(x=>!rq.has(x)).sort(()=>Math.random()-.5).slice(0,3).sort((x,y)=>RELIQUES.indexOf(x)-RELIQUES.indexOf(y));rq.add(l[0]);if(l[0]==='coeur'){max+=2;c+=2}if(l[0]==='griffe')ecl+=3};
  const {n,cases:C,courts}=tirer(),T=C.map(x=>x.type),alea=t=>t[Math.floor(Math.random()*t.length)];
  let pos=0,c=coeurs,cr=0,cle=false,pris=new Set(),tours=0,pics=0,ecl=0,mons=C.flatMap((x,i)=>x.type==='boss'?[{e:x.espece,q:-1,pos:i,v:3}]:[]);const bf=()=>(H===1)+a_('epee'),bp=()=>(H===0)+a_('ecu');
  const en=i=>mons.find(m=>m.pos===i),tour=i=>[...C[i].suite,...C[i].avant];
  const dist=()=>{const D=Array(C.length).fill(99),f=[pos];D[pos]=0;for(const i of f)for(const j of tour(i))if(D[j]===99){D[j]=D[i]+1;f.push(j)}return D};
  const moitie=k=>C.map((_,i)=>i).filter(i=>i>0&&i<n&&(i*2<n)===(k===0)),Z=[courts[0],moitie(0),courts[1],moitie(1)];
  const peupler=()=>{const D=dist();B.forEach((e,k)=>{if(mons.some(m=>m.q===k))return;const l=(Z[k]||moitie(k%2)).filter(i=>!en(i)&&T[i]!=='boss'&&D[i]>3);if(l.length)mons.push({e,q:k,pos:alea(l),v:M[e].v})})};
  const combat=m=>{const f=M[m.e],bo=m.q<0;let rel=(H===2)+a_('sablier'),dg=1,rage=0,et=-1,ar=f.a;if(H===4&&!bo&&--m.v<=0){mons=mons.filter(x=>x!==m);return true}
    if(!bo){if(Math.random()<q)dg=2;else rage=1}
    const fin=()=>{mons=mons.filter(x=>x!==m);if(bo){cr++;c=Math.min(c+2,max);pris.add(m.pos);choisir()}else{if(f.soin||a_('fiole'))c=Math.min(c+1,max);if(f.braise)ecl++}return true};
    while(true){if(bo&&et!==3-m.v){et=3-m.v;ar=Math.random()<q?niv.brise:6}
      if(ecl&&bo&&ar>4){ecl--;if(--m.v<=0)return fin();continue}
      const F=rage+f.t[0]+Math.floor(Math.random()*(f.t[1]-f.t[0]+1));let t,best;const ev=()=>{t=[d(),d()];best=[0,1].map(k=>{const h=t[k]+bf()>=ar,tue=h&&m.v<=dg,p=t[1-k]+bp()>=F;return{h,tue,p,s:(tue?3:h?1:0)+(p?1.1:0)}}).sort((x,y)=>y.s-x.s)[0]};ev();if(rel&&best.s<1.2){rel--;ev()}if(best.h)m.v-=dg;if(m.v<=0)return fin();if(!best.p&&--c<=0)return false}};
  const voie=()=>{const v=C[pos].suite;return v.length<2?v[0]:v.find(i=>(C[i].voie==='raccourci')===(Math.random()<court))??v[0]};
  const pas=v=>{v??=voie();const g=en(v);if(g&&!combat(g))return'mort';pos=v;if(pos===0){if(cr>=3)return'gagne';pris=new Set([...pris].filter(i=>!['piece','pont','coeur','cle'].includes(T[i])));peupler()}};
  const res=()=>{const t=T[pos],l=!pris.has(pos);if(t==='pics'){if(!a_('bottes')&&!(H===0&&pics++%2===0))c--}else if(t==='ressort'){for(let i=0;i<3;i++){const r=pas();if(r)return r}return res()}else if(!l)return;else if(t==='coeur'){pris.add(pos);c=Math.min(c+1,max)}else if(t==='cle'){pris.add(pos);cle=true}else if(t==='stele'&&cr<3){if(Math.random()<q+(H===1?.05:0)){pris.add(pos);ecl++}else c--}else if(t==='coffre'){if(cle||a_('rossignol')||Math.random()<q){cle=false;pris.add(pos);c=Math.min(c+1,max)}}};
  peupler();
  while(tours<100){tours++;let a=d(),b=d();while(b===a)b=d();
    const note=(k,i=pos)=>{if(!k){const t=T[i],l=!pris.has(i);return t==='pics'?-2:t==='stele'&&l?5:t==='coffre'&&l?4:t==='coeur'&&l?3:0}return Math.max(...C[i].suite.map(v=>v===0&&cr>=3?9:en(v)?(c>2?1:-1):note(k-1,v)))};
    const k=note(a)>=note(b)?a:b;let r;for(let i=0;i<k&&!r;i++)r=pas();if(r==='gagne')return[1,tours];if(r||(r=res())==='mort'||c<=0)return[r==='gagne'?1:0,tours];if(r==='gagne')return[1,tours];
    const D=dist();for(const m of [...mons]){let k=M[m.e].p;if(!k||!pos||D[m.pos]>(a_('cape')?2:6))continue;while(k-->0){const v=tour(m.pos).reduce((x,j)=>D[j]<D[x]?j:x);if(v===pos){if(!combat(m))return[0,tours];break}if(v===0||en(v))break;m.pos=v}}}
  return[0,tours]}
(async()=>{tirer=(await import('../../../trois-cristaux/plateau.js')).tirerPlateau;mondes=await import('../../../trois-cristaux/mondes.js');
console.log('victoires à 80 % d’énigmes réussies : chevalier, mage, voleur, nain, archère, barde');
for(const n of [1,2,3,4,5,6,8,9])console.log('niveau',n,[3,3,4,6,4,5].map((c,H)=>{let g=0;for(let i=0;i<NB;i++)g+=partie(H,mondes.niveau(n),c,Math.max(5,c),.8,i%2)[0];return Math.round(g/NB*100)+' %'}).join('  '))})();
