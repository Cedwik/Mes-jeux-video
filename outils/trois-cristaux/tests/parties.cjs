// Joue des parties entières toutes seules : node parties.cjs <héros 0-5> <taux d'erreur> [parties] [niveau, ou « defi »]
const {ouvrir}=require('./jeu.cjs');const [,,H,E,NB=2,NIV=1]=process.argv;(async()=>{const{b,p}=await ouvrir({width:360,height:640});
const fin=Date.now()+100000;const vus={};
await p.evaluate(n=>localStorage.setItem('trois-cristaux-profil',JSON.stringify({or:0,heros:['chevalier','mage','voleur','nain','archere','barde'],niveau:n,choix:n})),+NIV||1);await p.reload();await p.waitForFunction('window.essai');
await p.evaluate(g=>{essai.vite(12);window.garder_=g},!!process.env.CAPTURE);
for(let g=0;g<+NB;g++){
 await p.waitForSelector('#accueil:not([hidden])');for(let i=0;i<(g?0:+H);i++)await p.click('#h-apres');if(NIV==='defi'){await p.click('#defi');await p.click('#carte .principal')}else await p.click('#jouer');let t=0,err=null;
 while(Date.now()<fin){
  const r=await p.evaluate(E=>{const q=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetParent&&!e.disabled&&!e.closest('.roule')),pa=essai.partie;
   if(pa.coeurs<0||pa.pieces<0)return 'ETAT '+JSON.stringify(pa);
   if(!document.getElementById('voile').hidden){const of=q('.offre');if(of.length){of[Math.floor(Math.random()*of.length)].click();return}const e=essai.enigme,T=document.getElementById('carte-titre').textContent;
    if(!e){if(['Victoire !','La quête s’arrête ici'].includes(T.replace('\u00a0',' '))){const txt=[...document.querySelectorAll('#carte p')].map(x=>x.textContent).join(' | ');if(!window.garder_)q('#carte .principal')[0].click();return 'FIN '+T+' '+txt}return}
    const s=e.solution;if(e.rate===undefined){e.rate=Math.random()<E;window.vues=(window.vues||{});vues[T]=(vues[T]||0)+1;const i=q('.bas button')[0];if(Math.random()<.4&&i)i.click()}
    if(s.type==='choix'){const l=q('.reponse');(e.rate?l.find(x=>!x.dataset.juste):l.find(x=>x.dataset.juste))?.click()}
    else if(s.type==='dalles'){const l=q('.dalle');(e.rate?l[0]:l[[...s.appuis][0]])?.click()}
    else if(s.type==='souffle'){const l=q('.braise');if(l.length){const n=document.querySelectorAll('.braise.sur').length;(e.rate?l.find((x,i)=>!s.suite.includes(i)):l[s.suite[n]])?.click()}}
    else if(s.type==='runes'){const l=q('.rune');if(l.length===4){e.k=e.k||0;const m=document.querySelector('.compte').textContent.match(/(\d) sur 6/);if(m)l[e.rate?(s.suite[+m[1]]+1)%4:s.suite[+m[1]]]?.click()}}
    else {if(e.rate)q('#carte .principal')[0]?.click();else{document.querySelectorAll('.roue').forEach((r,i)=>{for(let n=0;n<6&&+r.querySelector('output').textContent!==s.code[i];n++)r.querySelector('button').click()});q('#carte .principal')[0]?.click()}}
    return}
   const vo=q('.voie');if(vo.length){window.vues=window.vues||{};const k=Math.random()<.5?0:1,n=vo[k].querySelector('b').textContent;vues[n]=(vues[n]||0)+1;vo[k].click();return}
   const re=q('#relance')[0];if(re&&Math.random()<.3){re.click();return}
   const d=q('.de');if(d.length===2&&/parade/.test(d[0].textContent)&&!document.querySelector('.roule')){window.vues=window.vues||{};const n=document.getElementById('duel-nom').textContent;vues['manche '+n]=(vues['manche '+n]||0)+1;const ru=q('#ruse')[0];if(ru&&Math.random()<.5){ru.click();return}const ec=q('#eclat')[0];if(ec&&(document.getElementById('duel').classList.contains('boss')||Math.random()<.2)){ec.click();return}if(Math.random()<.03){q('#fuir')[0]?.click();return}const F=+document.getElementById('duel-attaque').textContent,A=+document.getElementById('duel-armure').textContent,x=d.map(b=>b.textContent.match(/\d+/g).map(Number)).map(([f,p])=>(f>=A?1:0)+(p>=F?1:0));d[x[0]>=x[1]?0:1].click();return}
   if(d.length===2&&!document.querySelector('.roule')){const st=[...document.querySelectorAll('.de i')].map(x=>x.textContent);let k=st.findIndex(x=>/Arriv/.test(x));if(k<0)k=st.findIndex(x=>/énigme/.test(x));if(k<0)k=st.findIndex(x=>!/pics/.test(x));d[Math.max(k,0)].click();return}
   q('#lancer')[0]?.click()},+E);
  if(r){console.log(H,r);if(r.startsWith('ETAT'))err=1;break}await p.waitForTimeout(40)}
}
if(process.env.CAPTURE){await p.waitForTimeout(800);await p.screenshot({path:process.env.CAPTURE})}
console.log(JSON.stringify(await p.evaluate(()=>[essai.profil.or,essai.profil.niveau,essai.profil.succes,essai.profil.stats])));if(Date.now()>=fin)console.log('TEMPS ECOULE',JSON.stringify(await p.evaluate(()=>essai.partie)));await b.close()})()
