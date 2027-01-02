// Packs web/ twice: site/ (menu, headset + phone + PC, for a web link) and quest/ (headset only, no menu, for the Meta store).
import {build} from 'esbuild';import {readFileSync as R,writeFileSync as W,mkdirSync} from 'fs';
for(const d of ['quest','site'])mkdirSync(d,{recursive:true});
const r=await build({entryPoints:['web/js/game.js'],bundle:true,minify:true,format:'esm',write:false,charset:'utf8',alias:{three:'./web/js/three.module.js'},legalComments:'none',loader:{'.mp3':'binary'}});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
let h=R('web/index.html','utf8');
h=h.replace(/<script type="importmap">[\s\S]*?<\/script><script type="module"[^>]*><\/script>/,()=>`<script type="module">${js}</script><script>if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{})</script>`);
h=h.replace('<style>','<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon-512.png"><meta name="theme-color" content="#0c0b0a">\n<style>');
const start='<script type="module">';
const store=h.replace(/<main id="menu">[\s\S]*?<\/main>/,'<div hidden><button id="vr"></button><button id="go"></button><button id="mic"></button><p id="micnote"></p></div><button id="tap"><b>Липуны</b><span id="vrnote"></span></button>').replace('</style>','#tap{position:fixed;inset:0;width:100%;border-radius:0;background:#0c0b0a;border:0;box-shadow:none;display:grid;place-content:center;gap:14px;font-size:20px}#tap b{font:700 84px Impact,"Roboto Condensed",sans-serif;text-transform:uppercase;color:#e2d8c3}.play #tap{display:none}</style>').replace(start,'<script>self.LIPUNY_VR=1</script>'+start);
if(store.includes('id="menu"')||!store.includes('LIPUNY_VR=1'))throw new Error('store build failed');
for(const [D,H] of [['quest',store],['site',h]]){
W(D+'/index.html',H);if(D==='site')for(const n of [192,512])W(`site/icon-${n}.png`,R(`quest/icon-${n}.png`));
W(D+'/manifest.webmanifest',JSON.stringify({name:'Липуны',short_name:'Липуны',description:'VR-догонялки: липкие существа против игрока-монстра',lang:'ru',id:'./',start_url:'./',scope:'./',display:'fullscreen',orientation:'landscape',background_color:'#0c0b0a',theme_color:'#0c0b0a',categories:['games'],icons:[192,512].map(s=>({src:`./icon-${s}.png`,sizes:`${s}x${s}`,type:'image/png',purpose:'any'}))},null,2));
// the newest version from the network first, the saved copy only without internet; copies of the first versions, which showed the old game, are thrown out and their pages reload once
W(D+'/sw.js',`const C='lip2-${D}-${Date.now()}',F=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const k=await caches.keys(),old=k.some(x=>x.startsWith('lipuny-'));await Promise.all(k.filter(x=>x!==C&&(x.startsWith('lipuny-')||x.startsWith('lip2-${D}-'))).map(x=>caches.delete(x)));await self.clients.claim();if(old)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith((async()=>{const mine=async()=>(await caches.open(C)).match(r,{ignoreSearch:true});let t;try{const late=new Promise((_,no)=>t=setTimeout(no,8000)),a=await Promise.race([fetch(r.url,{cache:'no-cache'}),late]);if(a.ok)return a;return await mine()||a}catch{return await mine()||fetch(r)}finally{clearTimeout(t)}})())});
`);
}
console.log('index.html',(h.length/1e6).toFixed(2),'MB');
