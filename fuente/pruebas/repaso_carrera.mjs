// los errores de carrera: node arr2.mjs
import {abre} from './juego.mjs'; let mal=0; const ok=(t,c,x='')=>{if(!c)mal++;console.log(c?'  bien':'✗ MAL ',t,x)}; const {b,p,err}=await abre({W:800,H:450,cfg:{calidad:'minima',son:0,mus:0,radio:0,cuenta:0,podio:'no',previa:'no',tac:{ini:1}}}); p.setDefaultTimeout(60000); await p.waitForFunction(()=>J.estado==='menu'&&$('carga').classList.contains('fuera'));
await p.evaluate(()=>{$('estreno').hidden=true;window.pintaCarrera=()=>{};window.va=async o=>{if(J.estado!=='menu')alMenu();await new Promise(r=>setTimeout(r,300));Object.assign(CFG,{circuito:'mc-1929',coche:'gt3',modo:'carrera',vueltas:3,rivales:5,averias:0,desgaste:'x1',forma:'no',quali:'no',rebob:'si',limites:'libres',cielo:'dia'},o);aPista();await new Promise((r,j)=>{let n=0;const t=setInterval(()=>{if(J.estado==='carrera'){clearInterval(t);r()}else if(++n>500){clearInterval(t);j(Error('no arranca '+J.estado))}},60)});J.estado='carrera'};window.sim=(s,f)=>{for(let i=0;i<s*30;i++){simula(1/30);if(f?.())return i/30}return -1}});
// 1 formación y rebobinado, 15 botón de saltar
let r=await p.evaluate(async()=>{await va({forma:'si'});sim(40,()=>J.fase==='forma');const R={f:J.fase,bot:!$('bForma').hidden};sim(3);R.f2=J.fase;R.q=J.reb?.q.length;R.hay=!!J.reb;alMenu();await new Promise(r=>setTimeout(r,300));await va({modo:'crono',forma:'no'});R.bot2=$('bForma').hidden;return R}); ok('la formación no guarda instantes',r.f==='forma'&&!r.q,JSON.stringify(r)); ok('el botón de saltar se esconde',r.bot2);
// 3 cruzar, atrás y cruzar
r=await p.evaluate(()=>{const c=J.yo,N=J.T.N;J.fase='carrera';J.vTot=0;c.vuelta=0;c.tV=J.perfilYo.tiempo*1.1;J.invalida=false;c.mejor=Infinity;const pon=i=>{c.idx=i;cronometra(c,1/30)};c.idxP=N-3;pon(2);const a=c.mejor;pon(N-4);c.tV=5;pon(3);return{a,b:c.mejor,val:J.ultVal}}); ok('cruzar la meta dos veces no da récord',r.a>10&&r.b===r.a&&!r.val,JSON.stringify(r));
// 5 agarre
r=await p.evaluate(()=>SINC.has('agarre')); ok('el agarre no se guarda',r);
// 2 resistencia
r=await p.evaluate(async()=>{await va({modo:'resis',coche:'lmh',vueltas:5});const R={res:!!J.res};document.documentElement.classList.add('relevo');$('hRes').hidden=false;alMenu();await new Promise(r=>setTimeout(r,300));await va({modo:'carrera',coche:'gt3'});R.cl=document.documentElement.classList.contains('relevo');R.h=$('hRes').hidden;return R}); ok('de Resistencia a otra carrera quedan los mandos',r.res&&!r.cl&&r.h,JSON.stringify(r));
// 9 rebobinar tras vaciar la cola
r=await p.evaluate(()=>{J.fase='carrera';sim(12);const a=J.reb.q.length;J.reb.q.length=0;J.reb.np=200;sim(3);return[a,J.reb.q.length]}); ok('la cola de rebobinado se rellena tras el garaje',r[0]>20&&r[1]>10,r.join());
// 7 momento no se guarda
r=await p.evaluate(()=>{const a=!!puedeGuardar(),m=J.momento;J.momento={};const b=!!puedeGuardar();J.momento=m;return[a,b]}); ok('un Momento no se guarda como carrera',r[0]&&!r[1],r.join());
// 8 eliminado no rebobina
r=await p.evaluate(()=>{const a=!!puedeRebobinar();J.yo.fuera=1;const b=!!puedeRebobinar();J.yo.fuera=0;return[a,b]}); ok('eliminado no se puede rebobinar',r[0]&&!r[1],r.join());
// 4 neumático del plan
r=await p.evaluate(()=>{J.planYo={par:[1,2],k:['D','B'],n:0,av:1};J.orden.comp='D';J.yo.paradas=1;avisaPlan(J.yo);return J.orden.comp}); ok('tras parar, el neumático vuelve a automático',r==='auto',r);
// 13 marcha tras repetición
r=await p.evaluate(()=>/w: c\.w, marcha: c\.marcha/.test(abreReplay.toString())); ok('la repetición guarda la marcha',r);
// 6 eliminación
r=await p.evaluate(async()=>{await va({modo:'elim',rivales:1,coche:'gt3'});J.fase='carrera';sim(1);J.elim.t=.01;const o=J.coches.find(c=>!c.yo);J.pos=[J.yo,o];const t0=performance.now();const k=window.posiciones;simula(1/30);const R={f:J.fase,fin:!!J.yo.fin,fu:o.fuera};pausa();await new Promise(r=>setTimeout(r,6000));R.p=J.estado;$('pSeguir').click();await new Promise(r=>setTimeout(r,1500));if(J.estado==='cuenta')J.estado='carrera';R.p2=J.estado;await new Promise(r=>setTimeout(r,6500));R.e=J.estado;R.fin2=!$('fin').hidden;return R}).catch(e=>({x:String(e).slice(0,200)})); ok('ganar Eliminación y pausar: salen los resultados',r.fin2||r.e==='fin',JSON.stringify(r));
console.log('arr2 fallos',mal,'errores',err.length,err.slice(0,3)); await b.close(); process.exit(0);
