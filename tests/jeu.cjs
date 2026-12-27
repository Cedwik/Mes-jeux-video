const {chromium}=require('playwright'),fs=require('fs');
exports.ouvrir=async(vp={width:390,height:800})=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:vp,hasTouch:true});
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,300))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));
await p.route('**/cdn.jsdelivr.net/npm/three@0.186.1/**',r=>{const f=__dirname+'/node_modules/three/'+r.request().url().split('three@0.186.1/')[1];r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})});
await p.goto('http://localhost:8123/jeu/index.html');await p.waitForFunction('window.essai',null,{timeout:60000});return{b,p}};
