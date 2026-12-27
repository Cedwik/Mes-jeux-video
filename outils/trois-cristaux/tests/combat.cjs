// Captures d'un combat et du plateau peuplé, dans /tmp.
const {ouvrir}=require('./jeu.cjs');(async()=>{for(const [n,w,h] of [['tel',360,640],['pay',800,390]]){const{b,p}=await ouvrir({width:w,height:h});
await p.click('#jouer');await p.click('#vue');await p.waitForTimeout(3000);await p.screenshot({path:`/tmp/c_${n}0.png`});
await p.evaluate(k=>essai.placer(k,essai.cases[0].suite[0]),n==='tel'?6:4);await p.click('#lancer');await p.waitForSelector('#choix-des:not(.roule):not([hidden])');await p.click('.de');await p.waitForSelector('#fuir:not([hidden])',{timeout:20000});await p.waitForTimeout(1500);await p.screenshot({path:`/tmp/c_${n}1.png`});
await p.click('#fuir');await p.waitForSelector('#lancer:not([hidden])',{timeout:15000});console.log(n,'apres fuite',await p.evaluate(()=>[essai.partie.pos,essai.partie.coeurs]));await b.close()}})()
