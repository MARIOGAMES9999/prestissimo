#!/usr/bin/env python3
"""Construye el juego a partir de src/ y recursos/.  Uso: python3 construir.py
  index.html   un solo archivo con todo dentro (para pruebas)
  web/         edición de claude.ai: código, imágenes y datos en archivos sueltos y legibles
  abierta/     edición para cualquier alojamiento web: un solo archivo con conexión directa entre navegadores"""
import hashlib, base64, json, pathlib, re, shutil, struct, zlib
R = pathlib.Path(__file__).parent; REC = R / 'recursos'; SRC = R / 'src'; WEB = R / 'web'; ABI = R / 'abierta'
b64 = lambda p: base64.b64encode(p.read_bytes()).decode(); mini = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
IMG = [p for p in sorted(REC.glob('*')) if p.suffix in ('.webp', '.jpg')]
leeJS = lambda: '\n'.join(f'// ═════════ {p.name} ═════════\n' + p.read_text() for p in sorted(SRC.glob('*.js')))
# «{data:x}» en código minificado parece una URI de datos a ojos de un analizador: un espacio lo evita sin cambiar nada
MODS = sorted(p.stem for p in REC.glob('mod_*.json'))
VID = REC / 'videos'
BAN = sorted(p.stem[4:] for p in REC.glob('son_*.mp3')) # bancos de sonido
ENT = sorted((REC / 'entorno').glob('*.json')) # entorno real de cada circuito
def entorno(d): (d / 'datos' / 'entorno').mkdir(parents=True, exist_ok=True); [shutil.copy(q, d / 'datos' / 'entorno' / q.name) for p in ENT for q in (p, p.with_suffix('.webp'))]
def sonidos(d): (d / 'son').mkdir(exist_ok=True); [shutil.copy(REC / f'son_{k}.{x}', d / 'son' / f'{k}.{x}') for k in BAN for x in ('mp3', 'json')]; shutil.rmtree(d / 'mus', True); shutil.copytree(REC / 'mus', d / 'mus', ignore=shutil.ignore_patterns('*.md'))
limpia = lambda s: re.sub(r"\bdata:(?=[A-Za-z_$][\w$.]*[,}\s])", 'data: ', s)
import subprocess, sys, tempfile
IDI = R / 'idiomas'; TMP = pathlib.Path(tempfile.mkdtemp())
def idiomas(js):
    """Envuelve con tr$ los textos que tienen traducción y avisa de los que aún no la tienen"""
    ini = js.index('// ═════════ 01_'); (TMP / 'j.js').write_text(js[ini:]); en, fr = (json.loads((IDI / f).read_text()) for f in ('en.json', 'fr.json')); (TMP / 'k.json').write_text(json.dumps(list(en), ensure_ascii=False)); n = lambda *a: subprocess.run(['node', str(IDI / 'textos.mjs'), *a], capture_output=True, text=True)
    r = n('pone', str(TMP / 'j.js'), str(TMP / 'k.json')); sys.exit('Idiomas: ' + r.stderr[:900]) if r.returncode or not r.stdout else 0; q = {x['k']: x for x in json.loads(n('saca', str(TMP / 'j.js'), str(SRC / 'plantilla.html')).stdout)}; sin = set(json.loads((IDI / 'sin.json').read_text())); falta = [x for x in q if x not in en and x not in sin]
    (IDI / 'pendientes.json').write_text(json.dumps([{'es': x, 'ctx': q[x]['c'][:1]} for x in falta], ensure_ascii=False, indent=0)); print('idiomas:', len(en), 'textos;', len(falta), 'sin traducir' + (': ' + ' | '.join(x[:40] for x in falta[:4]) if falta else '')); mini2 = lambda d: json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    return js[:ini] + r.stdout, 'DATOS.idiomas={en:' + mini2(en) + ',\nfr:' + mini2(fr) + '};'
LLAV = (REC / 'amigos' / 'llaves.js').read_text().replace('</script', '<\\/script')
tres = limpia((REC / 'three.js').read_text().replace('</script', '<\\/script')); js, DICC = idiomas(leeJS()); js = limpia(js); css = (SRC / 'estilo.css').read_text() + (SRC / 'estilo2.css').read_text() + (SRC / 'estilo3.css').read_text() + (SRC / 'estilo4.css').read_text() + (SRC / 'estilo5.css').read_text() + (SRC / 'estilo6.css').read_text(); plant = (SRC / 'plantilla.html').read_text()

def incrustado(red='', mods=True):
    d = [f"DATOS[{json.dumps(p.stem)}]='data:image/{'webp' if p.suffix == '.webp' else 'jpeg'};base64,{b64(p)}';" for p in IMG]
    d += [f"DATOS.trees_img=DATOS.trees;DATOS.trees={(REC / 'trees.json').read_text()};"] + [f"DATOS.{n}={(REC / (n + '.json')).read_text()};" for n in ('sky', 'car', 'circuitos', *(MODS if mods else []))]
    if mods: d += [f"DATOS['ent_{p.stem}']={p.read_text()};DATOS['sat_{p.stem}']='data:image/webp;base64,{b64(p.with_suffix('.webp'))}';" for p in ENT]
    if mods: d += [f"DATOS['son_{k}']={(REC / f'son_{k}.json').read_text()};DATOS['sonm_{k}']='{b64(REC / f'son_{k}.mp3')}';" for k in BAN]
    fu = ''.join(f"@font-face{{font-family:'{f}';font-weight:{w};font-style:{st};font-display:swap;src:url(data:font/woff2;base64,{b64(REC / (a + '.woff2'))}) format('woff2')}}\n" for f, w, st, a in [('Barlow Condensed', 600, 'normal', 'barlow-condensed-latin-600-normal'), ('Barlow Condensed', 800, 'italic', 'barlow-condensed-latin-800-italic'), ('Barlow', 500, 'normal', 'barlow-latin-500-normal'), ('Barlow', 700, 'normal', 'barlow-latin-700-normal')])
    return plant.replace('/*FUENTES*/', fu).replace('/*ESTILO*/', css).replace('<!--MOTOR-->', '<script>' + tres + '</script>').replace('<!--DATOS-->', '<script>const DATOS={};\n' + '\n'.join(d) + '\n' + DICC + '</script><script>' + LLAV + '</script>' + red).replace('/*JUEGO*/', js)

def infla(s):
    b = base64.b64decode(s)
    for w in (-15, 15, 31):
        try: return zlib.decompress(b, w)
        except zlib.error: pass
    raise ValueError('compresión desconocida')
firma = lambda v, n: v - (1 << n) if v >= 1 << (n - 1) else v

def circuitos():
    C = json.loads((REC / 'circuitos.json').read_text()); (WEB / 'datos').mkdir(parents=True); L = []; G = {}
    for c in C:
        u = infla(c['d']); t = len(u) // 2; z = [u[i] | u[t + i] << 8 for i in range(t)]; v = [(q >> 1) ^ -(q & 1) for q in z]; n, g, p = c['n'], c['nx'] * c['ny'], 0; T = []
        for k in (n, n, n, g, 18 * 144): T.append(v[p:p + k]); p += k
        L.append({**{k: q for k, q in c.items() if k != 'd'}, 'v': {'x': T[0], 'y': T[1], 'h': T[2]}, 'rel': f'datos/relieve-{len(L) // 6 + 1}.json'}); G.setdefault(L[-1]['rel'], {})[c['id']] = {'cerca': T[3], 'lejos': T[4]}
    for f, q in G.items(): (WEB / f).write_text('{\n' + ',\n'.join(json.dumps(k) + ':' + mini(v) for k, v in q.items()) + '\n}')
    (WEB / 'datos/circuitos.json').write_text('[\n' + ',\n'.join(mini(c) for c in L) + '\n]')

def mallas(origen, pre, indice): # binario compacto → listas de números en archivos de tamaño moderado
    A = json.loads((REC / f'{origen}.json').read_text()); I = {}
    for lod in ('hi', 'lo'):
        u = infla(A[lod]['d']); I[lod] = []; piezas = []; junta = lambda o, n: [firma(u[o + i] | u[o + n + i] << 8, 16) for i in range(n)]
        for k, e in enumerate(A[lod]['meta']):
            nv = e['nv']; q = dict(e); q['p'] = junta(e['p'], nv * 3); q['q'] = [firma(x, 8) for x in u[e['q']:e['q'] + nv * 3]]; q['i'] = junta(e['i'], e['ni'])
            if 'u' in e: q['u'] = [round(x, 5) for x in struct.unpack(f'<{nv * 2}f', u[e['u']:e['u'] + nv * 8])]
            if 'a' in e: q['a'] = junta(e['a'], nv * 2)
            if 'o' in e: q['o'] = [firma(x, 8) for x in u[e['o']:e['o'] + nv]]
            piezas.append(mini(q))
        while piezas:
            t = [piezas.pop(0)]
            while piezas and sum(map(len, t)) + len(piezas[0]) < 700000: t.append(piezas.pop(0))
            f = f'datos/{pre}-{lod}-{len(I[lod]) + 1}.json'; (WEB / f).write_text('[\n' + ',\n'.join(t) + '\n]'); I[lod].append(f)
    if 'info' in A: I['info'] = A['info']
    (WEB / 'datos' / indice).write_text(mini(I))
def coche():
    mallas('car', 'coche', 'coche.json')
    for m in MODS: mallas(m, m.replace('_', '-'), m.replace('_', '-') + '.json')

INSTALABLE = """<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="icono-192.png">
<link rel="apple-touch-icon" href="icono-180.png">
<meta name="theme-color" content="#15171a">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Prestissimo">
<meta name="description" content="Juego de carreras 3D gratis en el navegador: 18 coches, MotoGP, 58 circuitos reales, retos diarios y multijugador.">"""

def huella(b): return hashlib.sha256(b).hexdigest()[:10]

def avisosSW(v):
    """La parte del trabajador de servicio que recibe avisos con el juego cerrado: firmas, cifrado y textos de la novedad en cada idioma"""
    t = (SRC / '09l_novedades.js').read_text(); saca = lambda k: re.search(k + r": '((?:[^'\\\\]|\\\\.)*)'", t).group(1).replace("\\\\'", "'"); n = [saca('titulo'), saca('lema')]; d = {'es': n, **{i: [json.loads((IDI / f'{i}.json').read_text()).get(x, x) for x in n] for i in ('en', 'fr')}}
    return LLAV + '\n' + (SRC / '13a0_cifrado.js').read_text() + f"const VERS = '{v}', NOVV = {json.dumps(d, ensure_ascii=False)};\n" + (SRC / 'sw' / 'avisos.js').read_text()

def instalable(a):
    """Lo que necesita la edición web para instalarse, descargarse entera y funcionar sin conexión. Devuelve la página ya con la lista de archivos"""
    v = re.search(r"v: '([\d.]+)', fecha", (SRC / '09l_novedades.js').read_text()).group(1)
    for n in ('icono-192', 'icono-512', 'icono-180', 'icono-mascara', 'icono-aviso'): shutil.copy(REC / f'{n}.png', ABI / f'{n}.png')
    shutil.rmtree(ABI / 'hd', True); shutil.copytree(REC / 'hd', ABI / 'hd'); shutil.rmtree(ABI / 'capturas', True); (ABI / 'capturas').mkdir()
    for n in ('nov_3', 'nov_2_0', 'nov_3_1'): shutil.copy(REC / f'{n}.webp', ABI / 'capturas' / f'{n}.webp')
    F = {str(p.relative_to(ABI)): [huella(p.read_bytes()), p.stat().st_size] for d in ('datos', 'son', 'mus', 'videos', 'hd') for p in sorted((ABI / d).rglob('*')) if p.is_file()}
    H = {p.stem: f'hd/{p.name}' for p in sorted((ABI / 'hd').iterdir())}; hh = huella(json.dumps([F[x] for x in H.values()]).encode()); hg = huella((a + json.dumps(F)).encode())
    a = a.replace('<!--PAQUETE-->', '<script>Object.assign(DATOS,' + json.dumps({'huellas': F, 'hd': H, 'huellaHd': hh, 'huella': hg}, separators=(',', ':')) + ')</script>')
    ico = [{'src': 'icono-192.png', 'sizes': '192x192', 'type': 'image/png'}]
    M = {'name': 'Prestissimo', 'short_name': 'Prestissimo', 'description': 'Juego de carreras 3D: coches, motos, circuitos reales, retos diarios y multijugador.', 'lang': 'es', 'start_url': './?app=1', 'scope': './', 'id': './', 'display': 'fullscreen', 'display_override': ['fullscreen', 'standalone'], 'orientation': 'any', 'launch_handler': {'client_mode': ['focus-existing', 'auto']}, 'background_color': '#15171a', 'theme_color': '#15171a', 'categories': ['games', 'sports'],
         'icons': ico + [{'src': 'icono-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'icono-mascara.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}],
         'shortcuts': [{'name': n, 'url': f'./?app=1#ir-{k}', 'icons': ico} for k, n in (('carrera', 'Carrera rápida'), ('multi', 'Multijugador'), ('crono', 'Contrarreloj'))],
         'screenshots': [{'src': f'capturas/{n}.webp', 'sizes': '1280x640', 'type': 'image/webp', 'label': t, **f} for n, t, f in (('nov_3', 'MotoGP', {'form_factor': 'wide'}), ('nov_3_1', 'Fórmula 1', {'form_factor': 'wide'}), ('nov_2_0', 'Carrera de piloto', {}))]}
    shutil.copy(R / 'cartero' / 'cartero.json', ABI / 'cartero.json'); (ABI / 'manifest.webmanifest').write_text(json.dumps(M, ensure_ascii=False, indent=1))
    (ABI / 'sw.js').write_text("""// Prestissimo sin conexión. La página tiene una caja por versión; los demás archivos van en un paquete aparte y se piden con su huella (?h=)
const CAJA = 'prestissimo-%s-%s', PAQ = 'paquete-prestissimo', FIJOS = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'icono-aviso.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(FIJOS.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => { const V = (await caches.keys()).filter(k => k.startsWith('prestissimo-') && k !== CAJA); await Promise.all(V.map(k => caches.delete(k))); await self.clients.claim(); if (V.length) setTimeout(() => estrenaV(V), 400); /* sin esperarlo: un aviso no sale hasta que termina la activación, y se bloquearían entre sí */ })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('x-paquete')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CAJA), guardada = await c.match('./');
      if (guardada && u.searchParams.has('app')) return guardada; // instalado: abre al momento lo que tiene; la versión nueva se prepara por detrás y avisa
      const red = fetch('./', { cache: 'no-cache' }).then(r => { if (r.ok) c.put('./', r.clone()); return r; });
      if (!guardada) return red; red.catch(() => { }); const lento = new Promise(f => setTimeout(() => f(null), 6000)); try { return await Promise.race([red, lento]) || guardada; } catch { return guardada; }
    })()); return;
  }
  if (u.searchParams.has('h')) { e.respondWith(caches.open(PAQ).then(c => c.match(e.request.url, { ignoreVary: true }).then(r => r || fetch(e.request).then(q => { if (q.ok && q.status === 200) c.put(e.request.url, q.clone()).catch(() => { }); return q; })))); return; }
  e.respondWith(caches.open(CAJA).then(c => c.match(e.request)).then(r => r || fetch(e.request)));
});
""" % (v, hg) + avisosSW(v)); print('paquete', len(F), 'archivos,', round(sum(x[1] for x in F.values()) / 1e6, 1), 'MB'); return a

def web():
    if WEB.exists(): shutil.rmtree(WEB)
    (WEB / 'img').mkdir(parents=True); D = {}
    for p in IMG: shutil.copy(p, WEB / 'img' / p.name); D['trees_img' if p.stem == 'trees' else p.stem] = f'img/{p.name}'
    circuitos(); coche(); shutil.copy(REC / 'sky.json', WEB / 'datos/cielos.json'); shutil.copy(REC / 'trees.json', WEB / 'datos/arboles.json')
    (WEB / 'three.js').write_text(tres); (WEB / 'juego.js').write_text(js); (WEB / 'estilo.css').write_text(css); (WEB / 'idiomas.js').write_text(DICC); (WEB / 'llaves.js').write_text(LLAV)
    h = re.sub(r'<style>.*?</style>', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;1,800&family=Barlow:wght@500;700&display=swap">\n<link rel="stylesheet" href="estilo.css">', plant, flags=re.S)
    h = h.replace('<!--MOTOR-->', '<script src="three.js"></script>').replace('<!--DATOS-->', '<script>const DATOS = ' + json.dumps(D, indent=1) + ';</script>\n<script src="idiomas.js"></script><script src="llaves.js"></script>').replace('<script>\n/*JUEGO*/\n</script>', '<script src="juego.js"></script>'); h = h.replace('<!--INSTALABLE-->\n', '<link rel="artifact-thumbnail" href="thumb.jpg">\n'); shutil.copy(REC / 'miniatura' / 'thumb.jpg', WEB / 'thumb.jpg'); (WEB / 'index.html').write_text(h)
    if VID.exists(): shutil.copytree(VID, WEB / 'videos', dirs_exist_ok=True)
    sonidos(WEB); entorno(WEB)
    F = [p for p in WEB.rglob('*') if p.is_file()]; print('web/', len(F), 'archivos,', round(sum(p.stat().st_size for p in F) / 1e6, 2), 'MB; mayor:', max(F, key=lambda p: p.stat().st_size).name, round(max(p.stat().st_size for p in F) / 1e6, 2), 'MB')

_t = pathlib.Path(tempfile.mkdtemp()) / 'juego.js'; _t.write_text(js); _r = subprocess.run(['node', '--check', str(_t)], capture_output=True, text=True)
if _r.returncode: sys.exit('Error de sintaxis, no se construye nada:\n' + _r.stderr[:900])
for _f in sorted(SRC.glob('*.js')): # un comentario a mitad de línea puede anular código sin avisar
    for _i, _l in enumerate(_f.read_text().splitlines(), 1):
        _q = re.sub(r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"|`(?:\\.|[^`\\])*`", '""', _l); _m = re.search(r'(?<![:\\/"])//(.*)$', _q)
        if _m and _q[:_m.start()].strip() and re.search(r'[\w\])]\.\w+ *(?:=[^=]|\(|\.\w)', _m.group(1)): sys.exit(f'Comentario que anula código en {_f.name}:{_i}: {_m.group(1)[:90]}')
_n = re.findall(r'^(?:async )?(?:function|const|let) ([A-Za-z0-9_]+)', js, re.M); _d = sorted({x for x in _n if _n.count(x) > 1})
if _d: sys.exit('Nombres repetidos: ' + ', '.join(_d))
h = incrustado(); (R / 'index.html').write_text(h); print('index.html', round(len(h.encode()) / 1e6, 2), 'MB'); web()
if (REC / 'trystero' / 'conexion.js').exists():
    ABI.mkdir(exist_ok=True); a = incrustado('<script>' + (REC / 'trystero' / 'conexion.js').read_text().replace('</script', '<\\/script') + '</script>', False); shutil.rmtree(ABI / 'datos', True); (ABI / 'datos').mkdir(); [shutil.copy(REC / f'{m}.json', ABI / 'datos' / f"{m.replace('_', '-')}.json") for m in MODS]; VID.exists() and shutil.copytree(VID, ABI / 'videos', dirs_exist_ok=True); shutil.rmtree(ABI / 'son', True); sonidos(ABI); entorno(ABI); a = a.replace('<!--INSTALABLE-->', INSTALABLE); a = instalable(a); (ABI / 'index.html').write_text(a); print('abierta/index.html', round(len(a.encode()) / 1e6, 2), 'MB')
