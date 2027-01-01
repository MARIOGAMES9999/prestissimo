// mandos, teclado, sonido y memoria: node arr3.mjs
import {abre} from './juego.mjs'; let mal=0; const ok=(t,c,x='')=>{if(!c)mal++;console.log(c?'  bien':'✗ MAL ',t,x)}; const {b,p,err}=await abre({W:900,H:600,cfg:{calidad:'minima',son:1,mus:0,radio:0,cuenta:0,podio:'no',previa:'no'}}); p.setDefaultTimeout(60000);
await p.evaluate(()=>{const bt=()=>Array.from({length:17},()=>({pressed:false,value:0}));window.__p0={id:'Mando A',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:bt(),timestamp:1};window.__p1={...window.__p0,id:'Mando B',index:1,axes:[0,0,0,0],buttons:bt()};window.__pads=[];navigator.getGamepads=()=>window.__pads});
await p.waitForFunction(()=>J.estado==='menu'&&$('carga').classList.contains('fuera')); const esp=ms=>p.waitForTimeout(ms);
// 1 memoria: cambiar de coche no acumula materiales
let r=await p.evaluate(async()=>{for(const k of ['estreno','novedades'])$(k).hidden=true;const L=COCHES.map(c=>c.id).slice(0,6),v=async id=>{CFG.coche=id;ES.tab==='coche'||pestana('coche');ponModelo?.();await new Promise(r=>setTimeout(r,60))};const med=()=>[M3.mats.size,M3.csm?.shaders?.size??-1];const A=[];for(let k=0;k<3;k++){for(const id of L)await v(id);A.push(med())}return A}).catch(e=>String(e).slice(0,200)); console.log('memoria',JSON.stringify(r));
// 5 valores de serie
r=await p.evaluate(()=>{$('cSerie').click();const M=CFG.ctl.man;return !!(M.dir&&M.cal&&M.com)}); ok('«Valores de serie» deja el mando entero',r);
// 3 preguntas
r=await p.evaluate(async()=>{const a=pregunta('a','b',['Seguir aquí','Salir'],0);document.querySelector('.velo.dlg:last-of-type')._atras();const x=await a;const c=pregunta('a','b',['Sí','No']);const d=[...document.querySelectorAll('.velo.dlg')].at(-1);d.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return[x,await c]}); ok('Escape y atrás responden lo que no cambia nada',r[0]===0&&r[1]===1,r.join());
// 15 dirección en un eje usado por el gas
r=await p.evaluate(()=>{const B=CFG.ctl.botones,g={...B};B.gas='a2+';CTL.cap={acc:'eje'};asignaBoton('a2');const R=[B.eje,B.gas];Object.assign(B,g);hazMapa();return R}); ok('un eje no manda en dos cosas',r[0]==='a2'&&r[1]===null,r.join());
// carrera
await p.evaluate(()=>{pestana('carrera');Object.assign(CFG,{circuito:'mc-1929',coche:'gt3',modo:'carrera',vueltas:5,rivales:3,forma:'no',quali:'no'});aPista()}); await p.waitForFunction(()=>J.estado==='carrera'); await p.evaluate(()=>{J.fase='carrera'}); await esp(300);
// 7 último mando
r=await p.evaluate(async()=>{window.__pads=[__p0,__p1];ENTR.p=__p1;const a=mandoActivo()?.index;ENTR.p=__p0;return[a,mandoActivo()?.index]}); ok('manda el último mando tocado',r[0]===1&&r[1]===0,r.join());
// 6 desconexión
r=await p.evaluate(async()=>{J.estado='carrera';J.fase='carrera';ENTR.p=__p0;ENTR.u='man';window.__pads=[];const e=new Event('gamepaddisconnected');e.gamepad=__p0;dispatchEvent(e);await new Promise(r=>setTimeout(r,150));return J.estado}); ok('al apagarse el mando, pausa',r==='pausa',r);
// 4 ventana desde la pausa y Escape
r=await p.evaluate(async()=>{const a=pregunta('a','b',['Sí','No']);const d=[...document.querySelectorAll('.velo.dlg')].at(-1);document.body.focus();dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',cancelable:true}));const q=await Promise.race([a,new Promise(r=>setTimeout(()=>r('nada'),300))]);return[q,J.estado,d.isConnected]}); ok('Escape cierra la ventana y sigue en pausa',r[0]===1&&r[1]==='pausa'&&!r[2],r.join());
// 9 sonido en pausa: repetición, foto
r=await p.evaluate(async()=>{const e=()=>SON.ctx?.state;const R=[e()];abreFoto();await new Promise(r=>setTimeout(r,200));R.push('foto',J.estado,e());cierraFoto();await new Promise(r=>setTimeout(r,200));R.push(J.estado,e());return R}); ok('en la foto y al volver a la pausa no suena el motor',r[3]!=='running'&&r[5]!=='running',r.join());
r=await p.evaluate(async()=>{for(let i=0;i<5;i++)pitido(500);const R=[];if(J.rep?.n>10||1){try{abreReplay();await new Promise(r=>setTimeout(r,300));R.push(J.estado);cierraReplay();await new Promise(r=>setTimeout(r,200));R.push(J.estado,SON.ctx?.state)}catch(e){R.push(String(e))}}return R}); ok('tras la repetición, callado',r.at(-1)!=='running',r.join());
// 10-11 muro: las teclas no conducen
r=await p.evaluate(()=>{J.estado='carrera';$('pausa').hidden=true;MURO.on=1;const t=k=>{const e=new KeyboardEvent('keydown',{key:k,code:k,cancelable:true,bubbles:true});for(const q in TEC)TEC[q]=0;dispatchEvent(e);return Object.values(TEC).some(Boolean)};const a=t('ArrowUp');MURO.on=0;const c=t('ArrowUp');dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowUp',code:'ArrowUp'}));$('previa').hidden=false;const d=t(' ');$('previa').hidden=true;return[a,c,d]}); ok('en el muro y antes de salir, flechas y espacio libres',!r[0]&&r[1]&&!r[2],r.join());
// 2 acelera solo con boxes pedidos
r=await p.evaluate(()=>{const a=CFG.tac.auto;CFG.tac.auto=1;J.fase='carrera';const f=(pp,g)=>{J.pidePit=pp;J.guia=g;const en={v:0,g:0,f:0};entradaTactil(en);return en.g};const R=[f(0,null),f(1,null),f(1,{})];CFG.tac.auto=a;J.pidePit=0;J.guia=null;return R}); ok('«Acelera solo» sigue dando gas al pedir boxes',r.join()==='1,1,0',r.join());
console.log('arr3 fallos',mal,'errores',err.length,err.slice(0,3)); await b.close(); process.exit(0);
