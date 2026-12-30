// todas las pinturas o diseños puestos en un coche: node galeria.mjs ac|di coche
import {abre,S} from './juego.mjs'; import {execSync} from 'child_process'; const [,,t='ac',co='gt3']=process.argv; const {b,p,err}=await abre({W:560,H:340,cfg:{calidad:'media',son:0,mus:0,coche:co,tac:{ini:1}}}); p.setDefaultTimeout(60000); await p.waitForFunction(()=>J.estado==='menu'&&$('carga').classList.contains('fuera')); const L=await p.evaluate(async([t,co,process_F])=>{await preparaMallas([co]);document.getElementById('inicio').style.visibility='hidden';window.requestAnimationFrame=()=>0;return Object.values(COSAS).filter(c=>c.t===t&&(!process_F||process_F.includes(c.id))).map(c=>c.id)},[t,co,process.argv[4]||""]); const F=[];
for(const id of L){await p.evaluate(([id,co])=>{CFG.coche=co;ES.tab='mira';ES.vista={id:co,cf:cfPremio(id,co)};ponModelo();ES.ang=.95;ES.giro=0;ES.alt=.17;J.t+=1.7;UNI.uT.value=J.t;for(let i=0;i<30;i++)ES.d=5.2;for(const e of document.querySelectorAll('body>*'))if(e.id!=='gl'&&e.tagName!=='SCRIPT')e.style.visibility='hidden';ES.d=undefined;const f=ES.ang;escaparate(.0001);ES.ang=f;escaparate(.0001)},[id,co]);const f=S+`gal_${co}_${id}.png`;await p.screenshot({path:f});F.push(f)} console.log(L.length,err.slice(0,4)); await b.close(); execSync(`python3 - <<'P'
from PIL import Image,ImageDraw
F=${JSON.stringify(F)}; W,H=360,218; n=4; im=Image.new('RGB',(W*n,H*((len(F)+n-1)//n)))
for i,f in enumerate(F):
    a=Image.open(f).convert('RGB').crop((60,60,460,303)).resize((W,H)); ImageDraw.Draw(a).text((8,6),f.split('gal_')[1][:-4],fill='white'); im.paste(a,(i%n*W,i//n*H))
im.save('${S}galeria_${t}_${co}.png')
P`); process.exit(0);
