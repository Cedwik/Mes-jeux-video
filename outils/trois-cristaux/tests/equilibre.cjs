// Simulation rapide des règles, sans affichage, pour régler la difficulté : node equilibre.cjs
// Reprend les règles de jeu.js ; à tenir à jour si elles changent.
const T='depart piece stele piece pics stele pont ressort cle boss piece pics stele piece coffre pont stele pics ressort piece boss piece coeur pics stele piece coffre ressort boss pics piece piece'.split(' ');
const N=32,d=()=>1+Math.floor(Math.random()*6),ec=(a,b)=>((b-a+N*1.5)%N)-N/2;
const B=['gluant','chauvesouris','gluant','squelette'];
function partie(H,M,coeurs,max,energie,q){
  let pos=0,c=coeurs,cr=0,cle=false,pris=new Set(),tours=0,pics=0,ecl=0,mons=[[9,'golem'],[20,'sorciere'],[28,'dragon']].map(([p,e])=>({e,q:-1,pos:p,v:3}));const bf=H===1?1:0,bp=H===0?1:0;
  const en=i=>mons.find(m=>m.pos===i);
  const peupler=()=>B.forEach((e,k)=>{if(mons.some(m=>m.q===k))return;const l=[1,2,3,4,5,6].map(x=>k*8+x).filter(i=>!en(i)&&T[i]!=='boss'&&Math.abs(ec(pos,i))>3);if(l.length)mons.push({e,q:k,pos:l[Math.floor(Math.random()*l.length)],v:M[e].v})});
  const combat=m=>{const f=M[m.e],bo=m.q<0;let rel=H===2,dg=1,rage=0,et=-1,ar=f.a;
    if(!bo){if(Math.random()<q)dg=2;else rage=1}
    const fin=()=>{mons=mons.filter(x=>x!==m);if(bo){cr++;c=Math.min(c+2,max);pris.add(m.pos)}else if(f.soin)c=Math.min(c+1,max);return true};
    while(true){if(bo&&et!==3-m.v){et=3-m.v;ar=Math.random()<q?4:6}
      if(ecl&&bo&&ar>4){ecl--;if(--m.v<=0)return fin();continue}
      const F=rage+f.t[0]+Math.floor(Math.random()*(f.t[1]-f.t[0]+1));let t,best;const ev=()=>{t=[d(),d()];best=[0,1].map(k=>{const h=t[k]+bf>=ar,tue=h&&m.v<=dg,p=t[1-k]+bp>=F;return{h,tue,p,s:(tue?3:h?1:0)+(p?1.1:0)}}).sort((x,y)=>y.s-x.s)[0]};ev();if(rel&&best.s<1.2){rel=false;ev()}if(best.h)m.v-=dg;if(m.v<=0)return fin();if(!best.p&&--c<=0)return false}};
  const pas=()=>{const g=en((pos+1)%N);if(g&&!combat(g))return'mort';pos=(pos+1)%N;if(pos===0){if(cr>=3)return'gagne';pris=new Set([...pris].filter(i=>!['piece','pont','coeur','cle'].includes(T[i])));peupler()}};
  const res=()=>{const t=T[pos],l=!pris.has(pos);if(t==='pics'){if(!(H===0&&pics++%2===0))c--}else if(t==='ressort'){for(let i=0;i<3;i++){const r=pas();if(r)return r}return res()}else if(!l)return;else if(t==='coeur'){pris.add(pos);c=Math.min(c+1,max)}else if(t==='cle'){pris.add(pos);cle=true}else if(t==='stele'&&cr<3){if(Math.random()<q+(H===1?.05:0)){pris.add(pos);ecl++}else c--}else if(t==='coffre'){if(cle||Math.random()<q){cle=false;pris.add(pos);c=Math.min(c+1,max)}}};
  peupler();
  while(tours<100){tours++;let a=d(),b=d();while(b===a)b=d();const note=n=>{for(let k=1;k<=n;k++){const i=(pos+k)%N;if(i===0&&cr>=3)return 9;if(en(i))return c>2?1:-1}const t=T[(pos+n)%N],l=!pris.has((pos+n)%N);return t==='pics'?-2:t==='stele'&&l?5:t==='coffre'&&l?4:t==='coeur'&&l?3:0};
    const n=note(a)>=note(b)?a:b;let r;for(let i=0;i<n&&!r;i++){r=pas()}if(r==='gagne')return[1,tours];if(r||(r=res())==='mort'||c<=0)return[r==='gagne'?1:0,tours];if(r==='gagne')return[1,tours];
    for(const m of [...mons]){let k=M[m.e].p,dd=ec(m.pos,pos);if(!k||!pos||Math.abs(dd)>6)continue;const s=Math.sign(dd);while(k-->0){const v=(m.pos+s+N)%N;if(v===pos){if(!combat(m))return[0,tours];break}if(v===0||en(v))break;m.pos=v}}}
  return[0,tours]}
const M=(b)=>({gluant:{a:3,t:[2,3],v:2,p:0},chauvesouris:{a:4,t:[2,4],v:2,p:2},squelette:{a:4,t:[3,5],v:3,p:1,soin:1},golem:{a:6,t:[3,4],p:0},sorciere:{a:6,t:[3,5],p:0},dragon:{a:6,t:[4,5],p:0}});
const V={jeu:[M(),[3,3,4,6]]};
for(const n in V)for(const q of [.6,.8,.95]){const r=[0,1,2,3].map(H=>{let g=0,t=0;for(let i=0;i<8000;i++){const x=partie(H,V[n][0],V[n][1][H],Math.max(5,V[n][1][H]),6,q);g+=x[0];t+=x[1]}return Math.round(g/80)+'% ('+(t/8000).toFixed(0)+'t)'});console.log(n,'énigmes réussies',q,r.join('  '))}
