const {chromium}=require('playwright');
exports.ouvrir=async(vp={width:390,height:800})=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:vp,hasTouch:true});
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,300))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));
await p.goto('http://localhost:8123/trois-cristaux/index.html');await p.waitForFunction('window.essai',null,{timeout:20000});return{b,p}};
