// Simulation rapide des règles, sans affichage, pour régler la difficulté : node equilibre.cjs
// Reprend les règles de jeu.js ; à tenir à jour si elles changent.
const d=()=>1+Math.floor(Math.random()*6),B=['gluant','chauvesouris','gluant','squelette'];let tirer;
function partie(H,M,coeurs,max,energie,q,court){
  const {n,cases:C,courts}=tirer(),T=C.map(x=>x.type),alea=t=>t[Math.floor(Math.random()*t.length)];
  let pos=0,c=coeurs,cr=0,cle=false,pris=new Set(),tours=0,pics=0,ecl=0,mons=C.flatMap((x,i)=>x.type==='boss'?[{e:x.espece,q:-1,pos:i,v:3}]:[]);const bf=H===1?1:0,bp=H===0?1:0;
  const en=i=>mons.find(m=>m.pos===i),tour=i=>[...C[i].suite,...C[i].avant];
  const dist=()=>{const D=Array(C.length).fill(99),f=[pos];D[pos]=0;for(const i of f)for(const j of tour(i))if(D[j]===99){D[j]=D[i]+1;f.push(j)}return D};
  const moitie=k=>C.map((_,i)=>i).filter(i=>i>0&&i<n&&(i*2<n)===(k===0)),Z=[courts[0],moitie(0),courts[1],moitie(1)];
  const peupler=()=>{const D=dist();B.forEach((e,k)=>{if(mons.some(m=>m.q===k))return;const l=Z[k].filter(i=>!en(i)&&T[i]!=='boss'&&D[i]>3);if(l.length)mons.push({e,q:k,pos:alea(l),v:M[e].v})})};
  const combat=m=>{const f=M[m.e],bo=m.q<0;let rel=H===2,dg=1,rage=0,et=-1,ar=f.a;
    if(!bo){if(Math.random()<q)dg=2;else rage=1}
    const fin=()=>{mons=mons.filter(x=>x!==m);if(bo){cr++;c=Math.min(c+2,max);pris.add(m.pos)}else if(f.soin)c=Math.min(c+1,max);return true};
    while(true){if(bo&&et!==3-m.v){et=3-m.v;ar=Math.random()<q?4:6}
      if(ecl&&bo&&ar>4){ecl--;if(--m.v<=0)return fin();continue}
      const F=rage+f.t[0]+Math.floor(Math.random()*(f.t[1]-f.t[0]+1));let t,best;const ev=()=>{t=[d(),d()];best=[0,1].map(k=>{const h=t[k]+bf>=ar,tue=h&&m.v<=dg,p=t[1-k]+bp>=F;return{h,tue,p,s:(tue?3:h?1:0)+(p?1.1:0)}}).sort((x,y)=>y.s-x.s)[0]};ev();if(rel&&best.s<1.2){rel=false;ev()}if(best.h)m.v-=dg;if(m.v<=0)return fin();if(!best.p&&--c<=0)return false}};
  const voie=()=>{const v=C[pos].suite;return v.length<2?v[0]:v.find(i=>(C[i].voie==='raccourci')===(Math.random()<court))??v[0]};
  const pas=v=>{v??=voie();const g=en(v);if(g&&!combat(g))return'mort';pos=v;if(pos===0){if(cr>=3)return'gagne';pris=new Set([...pris].filter(i=>!['piece','pont','coeur','cle'].includes(T[i])));peupler()}};
  const res=()=>{const t=T[pos],l=!pris.has(pos);if(t==='pics'){if(!(H===0&&pics++%2===0))c--}else if(t==='ressort'){for(let i=0;i<3;i++){const r=pas();if(r)return r}return res()}else if(!l)return;else if(t==='coeur'){pris.add(pos);c=Math.min(c+1,max)}else if(t==='cle'){pris.add(pos);cle=true}else if(t==='stele'&&cr<3){if(Math.random()<q+(H===1?.05:0)){pris.add(pos);ecl++}else c--}else if(t==='coffre'){if(cle||Math.random()<q){cle=false;pris.add(pos);c=Math.min(c+1,max)}}};
  peupler();
  while(tours<100){tours++;let a=d(),b=d();while(b===a)b=d();
    const note=(k,i=pos)=>{if(!k){const t=T[i],l=!pris.has(i);return t==='pics'?-2:t==='stele'&&l?5:t==='coffre'&&l?4:t==='coeur'&&l?3:0}return Math.max(...C[i].suite.map(v=>v===0&&cr>=3?9:en(v)?(c>2?1:-1):note(k-1,v)))};
    const k=note(a)>=note(b)?a:b;let r;for(let i=0;i<k&&!r;i++)r=pas();if(r==='gagne')return[1,tours];if(r||(r=res())==='mort'||c<=0)return[r==='gagne'?1:0,tours];if(r==='gagne')return[1,tours];
    const D=dist();for(const m of [...mons]){let k=M[m.e].p;if(!k||!pos||D[m.pos]>6)continue;while(k-->0){const v=tour(m.pos).reduce((x,j)=>D[j]<D[x]?j:x);if(v===pos){if(!combat(m))return[0,tours];break}if(v===0||en(v))break;m.pos=v}}}
  return[0,tours]}
const M=(b)=>({gluant:{a:3,t:[2,3],v:2,p:0},chauvesouris:{a:4,t:[2,4],v:2,p:2},squelette:{a:4,t:[3,5],v:3,p:1,soin:1},golem:{a:6,t:[3,4],p:0},sorciere:{a:6,t:[3,5],p:0},dragon:{a:6,t:[4,5],p:0}});
const V={jeu:[M(),[3,3,4,6]]};
(async()=>{tirer=(await import('../../../trois-cristaux/plateau.js')).tirerPlateau;
for(const n in V)for(const court of [0,1])for(const q of [.6,.8,.95]){const r=[0,1,2,3].map(H=>{let g=0,t=0;for(let i=0;i<3000;i++){const x=partie(H,V[n][0],V[n][1][H],Math.max(5,V[n][1][H]),6,q,court);g+=x[0];t+=x[1]}return Math.round(g/30)+'% ('+(t/3000).toFixed(1)+'t)'});console.log(n,court?'raccourcis':'détours   ','énigmes réussies',q,r.join('  '))}})();
