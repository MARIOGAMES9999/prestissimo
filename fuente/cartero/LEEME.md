# El cartero de los avisos

Con el juego instalado, los avisos (mensajes, solicitudes, invitaciones, versiones nuevas) pueden llegar con el juego cerrado. Los servicios que los entregan, los de Google, Apple y Microsoft, solo aceptan envíos desde un servidor. `cartero.js` es ese servidor: un archivo, sin base de datos ni nada que instalar.

Qué hace: recibe del juego un aviso ya cifrado y un sobre con la dirección del dispositivo, abre el sobre, firma el envío y lo reenvía. No guarda nada, no sabe quién escribe a quién y no puede leer el aviso.

Sin él, el juego sigue funcionando: los avisos llegan cuando el sistema revisa el juego, una o dos veces al día en Chrome y Edge, y no llegan en iPhone.

## Ponerlo en marcha

1. Crea las claves: `node genera.mjs carpeta`. Deja `cartero-listo.js`, con las claves dentro (no lo publiques), y enseña las dos claves públicas, `k` y `x`.
2. Crea un Worker en Cloudflare (el plan gratuito admite 100.000 peticiones al día), sustituye su código por el de `cartero-listo.js` y despliégalo. También vale Deno Deploy: es el mismo archivo.
3. Abre su dirección: tiene que contestar `{"cartero":"Prestissimo",…}`.
4. Pon la dirección en `cartero.json`, en la raíz de la web: `{ "u": "https://…workers.dev" }`. Si las claves públicas no son las que lleva el juego, añádelas: `"k"` y `"x"`. No hace falta sacar otra versión.

Quien ya tuviera los avisos activados se suscribe solo la próxima vez que abra el juego.

## Al sacar una versión

`node avisa_version.mjs 4.5` avisa a todos los dispositivos con avisos. El juego de cada uno comprueba en la web que la versión existe antes de enseñar nada. Además, quien ya la tiene se lo cuenta a sus amigos.
