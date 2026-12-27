// Captures de deux plateaux différents et d'un carrefour, dans /tmp.
const {ouvrir}=require('./jeu.cjs');(async()=>{const{b,p}=await ouvrir({width:360,height:640});await p.evaluate(()=>essai.vite(5));
await p.click('#jouer');await p.click('#vue');await p.waitForTimeout(2000);await p.screenshot({path:'/tmp/k1.png'});
await p.evaluate(()=>{const i=essai.cases.findIndex(c=>c.suite.length>1);essai.poser(i)});await p.click('#vue');await p.click('#lancer');await p.waitForSelector('#choix-des:not(.roule):not([hidden])');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/k2.png'});
await p.click('.de');await p.waitForSelector('#carrefour:not([hidden])',{timeout:9000});await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/k3.png'});
await p.click('#ouvrir-menu');await p.click('text=Revenir au choix du héros');await p.waitForTimeout(500);await p.click('#jouer');await p.click('#vue');await p.waitForTimeout(2000);await p.screenshot({path:'/tmp/k4.png'});await b.close()})()
