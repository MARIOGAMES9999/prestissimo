# Código original de Prestissimo

Lo que hay en la raíz del repositorio es el juego ya montado. Aquí está todo lo necesario para modificarlo y volver a montarlo.

## Montar el juego

Hacen falta Python 3 y Node (comprueba la sintaxis y prepara las traducciones).

```bash
python3 construir.py
```

Genera tres ediciones: `index.html` (un solo archivo, para pruebas), `web/` (archivos sueltos y legibles) y `abierta/`, que es la que se copia a la raíz para GitHub Pages: `index.html`, `sw.js`, `manifest.webmanifest`, iconos, `datos/`, `videos/`, `son/`, `mus/`, `hd/` y `capturas/`. El juego pide cada archivo con su huella, que se calcula al montar: si cambias uno, vuelve a montar.

## Carpetas

- `src/`: el juego. JavaScript sin dependencias, que se une por orden alfabético, más los estilos y la plantilla. Al publicar una versión se añade su entrada en `09l_novedades.js`; el número de versión sale de ahí.
- `recursos/`: texturas, cielos, circuitos, tipografías, modelos ya exportados (`mod_*.json`), bancos de sonido (`son_*`) y vídeos del menú.
- `recursos/trystero/`: la conexión en línea de la edición abierta. Se edita `fuente.mjs` y se vuelve a montar con `npm install trystero @noble/secp256k1 esbuild` y `npx esbuild fuente.mjs --bundle --format=iife --outfile=conexion.js`.
- `recursos/amigos/`: las firmas de los amigos. Se edita `fuente.mjs` y se monta con `npm install @noble/secp256k1 esbuild` y `npx esbuild fuente.mjs --bundle --format=iife --minify --outfile=llaves.js`.
- `idiomas/`: `en.json` y `fr.json` llevan cada texto en español con su traducción. Se escribe en español en `src/` y el constructor hace el resto: avisa de lo que falte y lo deja en `pendientes.json`. Para añadirlo, `python3 idiomas/junta.py archivo.json` con `{"texto": ["inglés", "francés"]}`, o `null` si no se traduce. Lo que va detrás de § distingue dos sentidos de la misma palabra y no se ve.
- `cartero/`: el reenviador de los avisos con el juego cerrado, con sus instrucciones. Su dirección va en `cartero.json`.
- `modelado/`: los coches y las personas, descritos con código y convertidos en malla con Blender como módulo de Python (`pip install bpy numpy scipy scikit-image`). `exporta.py f1|f2|v10|fe` para monoplazas, `turismo.py <coche>` para los demás, `moto.py` para la MotoGP y `persona.py` para pilotos y mecánicos. `alta_definicion.py` prepara los cielos y suelos de la calidad Máxima (`recursos/hd/`) a partir de los originales de Poly Haven.
- `sonido/`: de la grabación al motor (`pip install numpy scipy soundfile pillow` y ffmpeg). `descarga.py` baja las 49 grabaciones originales (unos 97 MB), `construye.py` fabrica los motores, `efectos.py` los efectos y `simula.py` compara el resultado con la grabación real. `fuentes.py` dice qué tramo de cada grabación se usa y `equipos.json`, qué pasada le toca a cada escudería.
- `entorno/`: de los mapas al decorado de cada circuito (`pip install numpy scipy pillow shapely mapbox-vector-tile`). `genera.py` baja edificios, bosques, agua, calles y color del terreno y deja un `.json` y un `.webp` por circuito en `recursos/entorno/`. Necesita `circ.pkl`, el archivo intermedio con los trazados que fabrican `circ.py` y `nuevos.py` a partir de los datos originales de OpenStreetMap; no está en el repositorio porque el resultado final ya viene en `recursos/`.
- `pruebas/`: recorridos automáticos con Playwright. Por ejemplo, `node pruebas/garaje.mjs` después de montar. Las de amigos necesitan además `npm i ws`.

## Qué suele tocarse

- Amigos: por dónde viajan los avisos, `src/13a_correo.js`; cuenta y nombre de usuario, `src/13b_cuenta.js`; mensajes e invitaciones, `src/13c_amigos.js`; lo que se comparte y los circuitos propios, `src/13d_comparte.js`; la ventana, `src/13e_ventana.js`; avisos fuera del juego, `src/13f_avisos.js` y, en el trabajador de servicio, `src/sw/avisos.js`.
- Dibujar, modificar y renombrar circuitos: `src/09zk_circuitos.js`.
- Dificultad de la IA, del 1 al 120, y techo de cada vehículo: `src/02c_nivel.js`.
- Recompensas: racha, cajas, monedas, pase, tienda y desafíos, con todos sus números, en `src/14a_premios.js`; pinturas, diseños, cascos, humo, estelas y celebraciones, `src/14b_pinturas.js`; la caja en 3D, `src/14c_cofre.js`; las pantallas, `src/14d_recompensas.js`. El catálogo grande está en `src/14aa_catalogo.js` y sus dibujos y efectos, en `src/14bb_dibujos.js` y `src/14bc_dibujos2.js`. Si cambias piezas de ahí, vuelve a hacer las miniaturas con `node pruebas/miniaturas_coleccion.mjs ac` (y `di`, `ca`, `es`, `cb`): dejan las láminas `recursos/col_*.webp`, en el mismo orden que el catálogo.
- Escuderías, pilotos y calendario: `src/11b_datos.js`. Colores y formas de cada réplica: `src/11a_replicas.js`.
- Fichas de los coches: `src/03_coches.js`. Física: `src/02_fisica.js` y `src/09q_simulacion.js`.
- Carácter de cada motor (volumen, petardeo, turbo): tablas `VOZ` y `CARF1` de `src/08_audio.js`.
- Motos: pilotos, equipos y modelo en `src/06f_moto.js`; su física, en `src/02_fisica.js`. Lugares reconocibles de cada circuito: `src/05g_hitos.js`. Lecciones: `src/12g_escuela.js`.
- Economía y dificultad del Mánager: `src/12d_manager.js`. Carrera de piloto: `src/12c_piloto.js`.

Las licencias de los materiales de terceros están en el README de la raíz y en `licencias/`.
