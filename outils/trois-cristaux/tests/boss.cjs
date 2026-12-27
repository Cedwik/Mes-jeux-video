// Captures des épreuves, de la ruse et des trois boss, dans /tmp.
const {ouvrir}=require('./jeu.cjs');(async()=>{const{b,p}=await ouvrir({width:360,height:640});await p.click('#jouer');await p.waitForTimeout(500);
for(const n of ['ruse','golem','sorciere','dragon']){await p.evaluate(n=>{essai.jouerEnigme(essai.parNom[n]())},n);await p.waitForTimeout(n==='dragon'?2600:400);await p.screenshot({path:`/tmp/b_${n}.png`});await p.click('.bas button:last-child')}
await p.evaluate(()=>essai.vite(6));const cases={golem:8,sorciere:19,dragon:27};
for(const n in cases){await p.evaluate(i=>essai.poser(i),cases[n]);await p.click('#lancer');await p.waitForSelector('#choix-des:not(.roule):not([hidden])');await p.click('.de');await p.waitForSelector('#voile:not([hidden])',{timeout:15000});await p.click('.bas button:last-child');await p.waitForSelector('#fuir:not([hidden])',{timeout:15000});await p.waitForTimeout(1200);await p.screenshot({path:`/tmp/b_${n}2.png`});await p.click('#fuir');await p.waitForSelector('#lancer:not([hidden])',{timeout:15000})}
await b.close()})()
