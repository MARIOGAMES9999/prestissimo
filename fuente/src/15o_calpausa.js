// ───────────────────────── Cambiar la calidad desde la pausa ─────────────────────────
// La nitidez cambia en el acto. Los árboles, el público, las sombras o el detalle del circuito se deciden al construirlo, así que se vuelve a montar con la carrera guardada en la mano y se sigue
// justo donde estaba. En línea, a pantalla partida o en plena clasificación no se puede parar a montar: ahí cambia la nitidez y el resto espera a la próxima carga
const CALM = ['casc', 'sombra', 'farS', 'arboles', 'hierba', 'env', 'tex', 'publico', 'aniso', 'lod', 'humo', 'det', 'hd', 'lig'], sinEmpezar = () => ['intro', 'luces', 'forma'].includes(J.fase);
const remontable = () => !J.red && nJug() < 2 && !J.q && !J.momento && !J.leccion && !J.caos && !J.prueba && !J.der && J.ev?.tipo !== 'man' && (puedeGuardar() || sinEmpezar() || J.fase === 'libre' && ['crono', 'libre'].includes(CFG.modo) && !J.yo.parada && !J.yo.enPit && !J.iaPit);
function pintaCalP() {
  const s = $('pCal'); s.textContent = ''; const a = CFG.calidad === 'auto' ? M3.calidad : calidadAutoDe(); for (const [k, n] of [['auto', `${tr$('Automática')} (${tr$(NIVELES[a] || 'Media')})`], ...['minima', 'baja', 'media', 'alta', 'ultra'].map(k => [k, tr$(NIVELES[k])]), ...(hdListo() ? [['maxima', tr$(NIVELES.maxima)]] : []), ['propia', tr$(NIVELES.propia)]]) s.append(new Option(n, k)); s.value = CFG.calidad;
  $('pCalN').textContent = remontable() ? sinEmpezar() ? 'La carrera no ha empezado: se vuelve a preparar la salida con la calidad que elijas.' : 'Al cambiarla, el circuito se vuelve a montar y sigues justo donde estabas.' : 'Aquí cambia ya la nitidez. El resto, la próxima vez que se cargue el circuito.';
}
const calidadAutoDe = () => { const c = CFG.calidad; try { CFG.calidad = 'auto'; return calidadAuto(); } finally { CFG.calidad = c; } };
async function cambiaCalP(n) {
  if (n === 'propia' && !CFG.graf) CFG.graf = ajustesDe(M3.calidad); CFG.calidad = n; guarda(); $('calidad').value = n; const nn = calidadAuto(), q = calidadDe(nn), v = M3.cal; if (CALM.some(k => (q[k] || 0) !== (v[k] || 0)) && remontable()) return remonta();
  M3.cal = { ...v, px: q.px, min: q.min, rel: q.rel, msaa: q.msaa, blur: q.blur, bloom: q.bloom }; quitaAlivio(); M3.ancho = 1; redimensionar(innerWidth, innerHeight); const P = M3.post; P.rtE?.depthTexture.dispose(); P.rtE?.dispose(); P.rtE = null; J.corte = true; if (J.estado === 'pausa') try { cuadro(1e-4); } catch (e) { apuntaFallo(e, 'al cambiar la calidad'); } pintaCalP();
}
async function remonta() {
  const fa = J.fase, ini = sinEmpezar(), ia = !!J.iaYo && !J.res?.q, cam = J.camM, ret = J.retado, k = J.traza, mr = J.mejorAbs; J.semR = J.semilla; if (!ini) { const { C, G } = fotoCarrera(); J.sigue = JSON.parse(JSON.stringify({ ...G, C }, aTexto)); } await aPista(true); J.semR = undefined; if (J.estado !== 'pausa') return; J.camM = cam; J.retado = ret; if (fa === 'libre') { J.fase = 'libre'; J.traza = k; J.mejorAbs = mr; } if (ia) conduceIA(); preparaPausa(); $('pausaT').textContent = 'En pausa'; $('pIA').textContent = J.iaYo ? 'Volver a conducir yo' : 'Que conduzca la IA'; $('pCal').focus();
}
function enlazaCalP() { $('pCal').onchange = e => cambiaCalP(e.target.value); }
