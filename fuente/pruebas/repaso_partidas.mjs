// los errores de partidas, premios y calendario: node arr1.mjs
import {abre} from './juego.mjs'; let mal=0; const ok=(t,c,x='')=>{if(!c)mal++;console.log(c?'  bien':'✗ MAL ',t,x)}; const {b,p,err}=await abre({W:1280,H:800,cfg:{calidad:'minima',son:0,mus:0,radio:0,cuenta:0,podio:'no'}}); p.setDefaultTimeout(60000); await p.waitForFunction(()=>J.estado==='menu'&&$('carga').classList.contains('fuera'));
const r=await p.evaluate(async()=>{for(const k of ['estreno','novedades'])$(k).hidden=true;const R={};abreHub('pil');const A=HUB.asis;/* piloto nuevo con dorsal ocupado */const hz=(num)=>{const A={...structuredClone({n:'Piloto Prueba',nac:'ES',num,edad:20,cal:'completo',modo:'nuevo',est:Object.keys(ESTILOS)[0],cas:{a:'#fff',b:'#000',c:'#f00',d:'liso'},cf:{}}),W:nuevoMundo?.('pil')||HUB.asis.W};return A};R.ok=1;
 // 1 ofertas con la propia
 R.mioOf=/mio: o\.mio/.test(ofertas.toString());
 // 7 dorsales
 const W=structuredClone(HUB.asis?.W||leeMundo('pil'));if(W&&W.pil){const P=parrillaDe(W,'f1');P[3].num=P[0].num;P[5].num=P[1].num;dorsales(W);const N=parrillaDe(W,'f1').map(p=>p.num);R.dors=new Set(N).size===N.length;}
 // 12 racha de la semana en cambio de año
 const H={dia:20261231,racha:4,rm:4,dias:{20261228:1,20261229:1,20261230:1,20261231:1,20260901:1}};const dr=window.diaReto,ay=window.ayerDe;window.diaReto=()=>20270101;window.ayerDe=()=>20261231;marcaDia(H);window.diaReto=dr;window.ayerDe=ay;R.dias=Object.keys(H.dias).join();R.racha=H.racha;
 // 10 protector
 const pr=PRM.pr,m=PRM.m;PRM.pr=3;entrega({pr:1},'pase');R.prot=[PRM.pr,PRM.m-m];PRM.pr=pr;PRM.m=m;PRM.x2=29;PRM.m=9999;R.x2=compraV('x2');PRM.x2=0;PRM.m=m;
 // 6 circuito que ya no existe
 const W2=structuredClone(W);W2.tipo='pil';W2.r={f1:0,f2:0,fp:0};W2.yo={cat:'f1',eq:Object.keys(W2.eq)[0],obj:[]};W2.cal.f1[0]='propio-borrado';W2.cal.f1[4]='sala-x';revisaCal(W2);R.cal=W2.cal.f1.every(i=>cat.some(x=>x.id===i));
 // 5 siempre seco
 W2.cfg.clima='seco';R.seco=Array.from({length:60},()=>climaDe(W2,W2.cal.f1[1])).every(x=>x==='dia'||x==='noche');
 // 4 más de sesenta vueltas
 R.vt=/clamp\([^)]*ev \? 100 : 60/.test(prepararCarrera.toString())||/ev \? 100 : 60/.test(document.scripts[document.scripts.length-1].textContent);
 return R}); console.log(JSON.stringify(r)); ok('la oferta de tu equipo está protegida',r.mioOf); ok('sin dorsales repetidos',r.dors); ok('la semana no se borra en enero',r.dias==='20261228,20261229,20261230,20261231,20270101'&&r.racha===5,r.dias); ok('el protector que sobra se paga',r.prot[0]===3&&r.prot[1]>=250,r.prot.join()); ok('no se vende experiencia doble que no cabe',r.x2===false); ok('el circuito borrado se sustituye',r.cal); ok('siempre seco es siempre seco',r.seco); ok('más de 60 vueltas en los grandes premios',r.vt);
console.log('arr1 fallos',mal,'errores',err.length,err.slice(0,3)); await b.close(); process.exit(0);
