# Prestissimo

Juego de carreras 3D para el navegador, en español, inglés y francés: carrera de piloto, modo Mánager, 18 coches y una MotoGP, 58 circuitos reales con su entorno, escuela de pilotaje, boxes, límites de pista, pantalla partida para hasta cuatro personas, carreras en línea y amigos con chat e invitaciones.

No hay que instalar nada: se abre la página y se juega. Si quieres, el botón «Instalar el juego» del menú lo descarga entero (unos 65 MB) y lo deja con su icono, en su propia ventana, sin conexión y con la calidad Máxima. En Windows, Linux y Android va con Chrome o Edge; en Mac, también con Safari; en iPhone y iPad, desde Safari. Hace falta un navegador reciente con WebGL 2 (Chrome, Edge, Firefox o Safari).

## Jugar en línea

1. Entra en Multijugador y elige «Por internet».
2. Crea una sala y pulsa «Copiar invitación» o «Enviar por WhatsApp».
3. Quien abra ese enlace entra directamente en la sala. No necesita cuenta.
4. Todos tienen que usar la misma versión del juego. Si alguien no puede entrar, que recargue la página.

Quien lleva la sala puede expulsar o bloquear a otra persona. El bloqueo reconoce el navegador, no a la persona: para que no entre nadie más, cierra la sala.

Los navegadores se conectan directamente entre sí (WebRTC). Si alguna red no lo permite, los datos de la partida pasan por repetidores públicos de la red nostr, que también sirven para que los navegadores se encuentren. Ten en cuenta que:

- Quienes comparten el juego en línea pueden llegar a ver la dirección IP de los demás, y los repetidores ven la de quien se conecta.
- Por la reserva, los datos van cifrados con una clave que sale del código de la sala: quien tenga el código puede leerlos. No escribas datos personales en el chat.
- Quien llega con la carrera en marcha, o no quiere correr, puede verla. El ojo del marcador dice cuántas personas te están mirando a ti; los pilotos de la IA no cuentan.
- El icono del aparato (móvil, ordenador, consola, mando…) se deduce de lo que dice el navegador: puede equivocarse, y solo lo ven quienes están en la sala.
- La reserva tiene algo más de retardo. En la lista de pilotos aparece como «conexión de reserva».

Las posiciones de los coches van por un canal aparte, sin orden y sin repetir lo que se pierde: un paquete perdido no hace esperar a los siguientes. Cada uno lleva la hora exacta del cálculo, y el juego estima dónde está ahora cada coche con su velocidad, su giro y su frenada, el trazado y lo que esa persona hizo en ese punto en su vuelta anterior. Con mala señal se envía menos, para no llenar la cola. El marcador avisa si la señal es floja o mala.

Medido con dos navegadores conectados directamente a través de una red simulada, con coches GT3 en Barcelona (distancia entre donde se ve el coche de la otra persona y donde está):

| Red (ida, variación, pérdidas) | V5.1, error medio | V5.1, 95 % de las veces | V5.2, error medio | V5.2, 95 % de las veces |
| --- | --- | --- | --- | --- |
| 60 ms, ±20, 5 % | 0,83 m | 1,33 m | 0,04 m | 0,11 m |
| 120 ms, ±50, 12 % | 1,56 m | 64 m | 0,09 m | 0,20 m |
| Por la reserva (repetidor cercano, 27 ms) | 0,85 m | 1,40 m | 0,05 m | 0,13 m |

## Amigos

En el menú, «Amigos». Se elige un nombre de usuario único, con el que te añaden, y un nombre en el juego, el que se ve en pista. No pide correo ni contraseña. Con tus amigos puedes chatear, enseñarles tu coche o tu escudería del Mánager, tus estadísticas, logros, circuitos y tiempos, ver su perfil y qué están haciendo, e invitarlos a tu sala: les sale un aviso y entran con un botón.

Los circuitos que dibujas llevan permiso: solo verlo, usarlo en salas o uso libre. Los de uso libre se pueden publicar en Comunidad para que los encuentre cualquiera.

De cada vehículo se guardan cinco diseños. Se pueden enviar a un amigo, con sus calcomanías, o publicar en la comunidad con tu nombre de usuario. Ahí van sin calcomanías, porque nadie revisa las imágenes.

Conviene saber:

- No hay servidor propio. La cuenta es un par de claves que solo está en tus dispositivos. El código de cuenta sirve para abrirla en otro y para recuperarla: sin él no se puede recuperar. No se lo des a nadie.
- Los mensajes van cifrados de extremo a extremo y esperan en repetidores públicos de la red nostr hasta que la otra persona abre el juego. Los repetidores ven la dirección IP de quien se conecta y qué clave recibe algo, pero no quién lo manda ni qué dice. Suelen guardarlo semanas, no para siempre.
- El nombre de usuario, el nombre en el juego, el casco, la frase y el nivel los puede ver cualquiera que te busque. El perfil completo y si estás conectado, solo tus amigos.
- El nombre de usuario es del primero que lo reserva, y todos los navegadores lo comprueban con su firma. Al no haber una autoridad central, alguien que modificara el juego podría intentar saltárselo, pero no hacerse pasar por un amigo que ya tengas: se reconocen por su clave.
- En el navegador, los avisos llegan con el juego abierto, aunque sea en otra pestaña. Con el juego cerrado, hace falta tenerlo instalado (siguiente apartado).

## Tabla mundial y clubes

En «Tabla mundial» hay un tiempo por persona para cada circuito y vehículo, por separado en Estándar y Simulación, en seco y con lluvia. Se consigue en contrarreloj, con el coche de serie. Desde ahí se puede correr contra el fantasma de cualquiera.

Los clubes son para tus amigos: quien lo funda pone nombre y colores e invita, hasta 20 personas. Cada semana hay un reto igual para todos (un circuito, un vehículo y un cielo) y la mejor vuelta reparte puntos: 25, 18, 15, 12, 10, 8, 6, 4, 2 y 1. La temporada dura ocho semanas.

No hay servidor que vigile, así que la comprobación la hace cada navegador:

- En contrarreloj se graba lo que hacen las manos (volante, pedales y marchas, sesenta veces por segundo), no solo el tiempo. Ocupa entre 10 y 35 KB por vuelta.
- Quien abre la tabla vuelve a correr cada vuelta con la física del juego y solo ve las que dan el mismo tiempo. Un tiempo inventado, un coche retocado, un atajo o una vuelta copiada de otra persona no cuadran.
- Lo que no se puede detectar: que conduzca un programa o que alguien juegue a cámara lenta.
- El nombre de usuario y la grabación de las vueltas que subes los puede ver cualquiera. No se sube nada sin que lo pidas, y se puede quitar. Lo del club (nombre, colores y miembros) va cifrado, y solo lo leen sus miembros.
- Las vueltas se guardan en los mismos repetidores públicos que los mensajes de Amigos, que pueden borrarlas pasado un tiempo. Si una versión nueva cambia la física, la tabla empieza de cero.

## Resistencia

Carreras de 10, 20, 40, 60 o 120 minutos con dos pilotos por coche. El depósito y los neumáticos se ajustan para que haya que parar varias veces, y en cada parada se elige quién sale. Mientras conduce el compañero se puede mirar, acelerar el tiempo o pedir que pare. Cada piloto tiene que conducir al menos el 20 % de la carrera. El cielo puede pasar del día a la noche, de la noche al día o recorrer un día entero; eso también se elige en las demás carreras.

## Recompensas

En «Recompensas», en la portada:

- Racha: cada día que entras te da una caja. La del séptimo día es de carbono y la del 28, la del campeón. Si faltas un día, un protector salva la racha; sin protector, vuelves al principio de esa semana, no a cero.
- Cajas: se abren con gestos (soltar pestillos, quitar la correa, aflojar la tuerca, levantar la tapa) y cada uno da una pista. También con teclado y mando, o de golpe. Las probabilidades están a la vista, y como mucho a las 25 cajas sale algo épico.
- Desafíos: uno fácil, uno medio y uno difícil cada día, entre 37. Se puede cambiar uno. Los tres dan otra caja.
- Pase del mes: 30 recompensas que se desbloquean con experiencia, no con monedas. Cada mes tiene su tema, con 7 piezas propias. Lo que quede sin recoger se entrega solo, y las piezas pasan después a la tienda.
- Monedas: se ganan corriendo y se gastan en la tienda, donde se ve exactamente lo que se compra. Las cajas no se venden y no hay dinero real en ninguna parte.
- Colección: 488 piezas en ocho clases, con filtro por rareza. Se ven en grande antes de comprarlas. Lo del coche y del piloto se pone en el garaje y solo cambia en el diseño que llevas puesto; el marco y el título, en el perfil. «Diseño aleatorio» propone combinaciones con lo que tienes.

Nada de esto cambia el rendimiento de los coches.

## Avisos con el juego cerrado

Con el juego instalado, en «Avisos fuera del juego» (Ajustes, o Amigos y tu cuenta) se activan los de mensajes, solicitudes, invitaciones, versiones nuevas y torneo del domingo, cada uno por separado. Al tocar uno se abre el chat, la solicitud o la sala.

- En Android, Windows, Mac y Linux va con Chrome o Edge; en iPhone y iPad, con el juego añadido a la pantalla de inicio desde Safari (iOS 16.4 o posterior).
- Van cifrados de un amigo a otro. Los entrega el servicio de avisos del dispositivo (Google, Apple, Microsoft o Mozilla), que ve que llega algo, no qué dice.
- Para que lleguen al momento hace falta el [cartero](fuente/cartero/LEEME.md), un reenviador que no guarda nada. La web del juego ya tiene el suyo; si montas otra copia, necesita uno propio. Sin él, Chrome y Edge miran si hay algo una o dos veces al día, cuando el sistema quiere, y en iPhone no llegan.

## Idiomas

Español de serie, inglés y francés. Se cambia en el menú principal o en Ajustes. Los textos están en [fuente/idiomas](fuente/idiomas): añadir otro idioma es añadir un archivo.

## Conducir girando el mando

Funciona con mandos de PlayStation (DualSense y DualShock 4) y de Nintendo Switch, en un ordenador con Chrome, Edge u Opera. En Controles, pestaña del mando, el juego comprueba si el tuyo tiene sensor y te guía para calibrarlo.

## Calidad y fluidez

- Automática, la de serie, busca la mejor calidad que cada equipo mueve con fluidez. Antes de salir recorre el circuito dibujándolo de verdad, para que lo que cuesta más la primera vez no caiga en carrera, y mide a qué ritmo va la gráfica en los tramos más pesados. Con eso ajusta lo que haga falta, y tras cada carrera sube o baja un peldaño si conviene. Si un equipo no aguanta 60 imágenes por segundo, se queda en 30 regulares.
- La calidad se puede cambiar en plena carrera, desde la pausa. Corriendo en solitario, el circuito se vuelve a montar y se sigue en el mismo punto; en línea, a pantalla partida o en la clasificación cambia la nitidez y el resto espera a la próxima carga.
- Cualquier otra calidad se respeta tal cual, aunque vaya más lenta. En Ajustes se puede activar «Bajar la calidad si hace falta» para que también se recorte; viene desactivado.
- En todas las calidades se evita el trabajo que no se ve: los coches lejanos llevan menos detalle, el modelo completo de los rivales solo se usa de cerca, hasta Media tu coche se dibuja por fuera con el modelo de los rivales, las sombras lejanas y el retrovisor se rehacen con menos frecuencia, y no se mandan imágenes nuevas a la gráfica mientras tenga dos pendientes. En las pruebas, un tercio menos de triángulos por imagen que la V5.2 y menos de un 0,3 % de píxeles distintos.

La preparación tarda hasta unos 30 segundos (menos en línea), se puede cortar con «Empezar ya» y acortar o quitar en Ajustes, donde también se copia un informe de fluidez de la última carrera.

## Versiones

- V6.3 (01/01/2027): repaso a fondo, con más de sesenta errores corregidos. Caídas de la moto rehechas: el piloto se suelta, rueda y resbala hasta quedarse en el suelo, con su sombra, también en la repetición. En boxes, los coches ya no se atascan ni atraviesan al vecino cuando el box de al lado está ocupado. El neumático del plan solo vale para la parada prevista; el rebobinado no rompe la vuelta de formación ni revive a quien ha sido eliminado; cruzar la meta dos veces seguidas no da un récord. En línea, volver de segundo plano no quita la sala a quien la lleva, el campeonato sigue si cambia el anfitrión y la misma cuenta en dos dispositivos no se pisa los amigos. El retrovisor enseña siempre a quien va detrás (antes desaparecía a 26 metros en calidad mínima, 48 en media y 75 en alta) y algo más grande. Si el mando se apaga, la carrera se pausa; las preguntas se cierran con Escape sin elegir la opción peligrosa; cambiar muchas veces de coche en el garaje ya no acumula memoria.
- V6.2 (01/01/2027): veintidós vídeos nuevos en el menú, grabados con los circuitos, los coches y la luz actuales, en 1080p y con varias cámaras cada uno; sustituyen a los dieciséis anteriores, y cada modo enseña lo suyo (MotoGP, Caos, Resistencia, podio, boxes, coche de seguridad, fantasma del contrarreloj, cajas y pantalla partida).
- V6.1 (01/01/2027): en el muro del Mánager, el botón de adelantar pasa a ser el ERS de cada piloto, que se enciende y se apaga a voluntad, gasta batería y se corta solo al vaciarse; el DRS se abre automáticamente en todos los coches, en sus zonas y a menos de un segundo del de delante; los daños se ven en la tarjeta y en la clasificación, quitan más ritmo cuanto mayores son (también a los rivales) y repararlos alarga la parada; se elige el combustible de salida y el de cada parada, también antes de una carrera normal; el GRL de los pilotos sube o baja carrera a carrera según la edad y los resultados; anular una parada antes de la entrada la anula de verdad; y la sección de Resistencia solo aparece en su modo.
- V6 (31/12/2026): modo Resistencia, de 10 a 120 minutos y con cambio de piloto; el cielo pasa del día a la noche (o al revés) durante la carrera; la chapa se marca donde ha recibido el golpe, se sueltan piezas que quedan en la pista y en boxes se repara; coche de seguridad en pista para los accidentes graves (para lo leve sigue el virtual) y vuelta de formación; tabla mundial de contrarreloj con cada vuelta comprobada y fantasmas; clubes con liga semanal; deshacer y rehacer en el garaje; y la calidad se cambia desde la pausa.
- V5.5 (31/12/2026): el humo, la estela, el acabado, el dibujo, el casco y la celebración se guardan en cada diseño, y cambiarlos en uno no toca los demás; «Diseño aleatorio» propone en 3D una combinación con las piezas que se tienen, que se guarda en un hueco libre o en lugar del que se lleva; los cascos de la colección también se ponen en la MotoGP.
- V5.4 (31/12/2026): al acabar, si no se sigue mirando, el resto de la carrera se corre de verdad a toda velocidad hasta que todos cruzan la meta, y solo entonces salen el resultado, el podio y la telemetría (también en el Mánager); humos, estelas, acabados, diseños, cascos y celebraciones de la colección se ponen en el garaje, y el marco y el título, en el perfil; el mapa, la clasificación y los demás botones responden con otro dedo en el gas; el retrovisor viene puesto, se quita en la pausa y desaparece al terminar; y la clasificación del móvil mantiene un tamaño legible aunque se muevan los controles.
- V5.3 (31/12/2026): un tercio menos de trabajo para la gráfica con la misma imagen; Automática mide cada equipo, ajusta y aprende de una carrera a otra; las demás calidades se respetan tal cual, con una opción para recortarlas si hace falta (desactivada de serie); resolución variable sin parones en Automática; informe de fluidez con el tiempo de la gráfica, el reparto y el detalle por tramos.
- V5.2 (31/12/2026): conexión en línea más precisa, con un canal rápido para las posiciones, relojes mejor ajustados, predicción según el trazado y la forma de conducir de cada persona, y aviso de señal floja o mala; el circuito entero se repasa antes de salir, la resolución se decide entonces en lugar de cambiarla en marcha, la carrera se guarda a trozos y hay un informe de fluidez en Ajustes; previsión del tiempo de lo que queda de carrera debajo del mapa, en cualquier momento (también a pantalla partida y en el muro del mánager), con probabilidades calibradas; seguir una carrera guardada ya no falla con la IA, y vuelve a salir el aviso cuando el juego se bloquea.
- V5.1 (30/12/2026): con coche de seguridad virtual, la IA lleva la misma velocidad de referencia que se pide a quien juega, no adelanta y recibe las mismas sanciones, y el marcador dice a cuánto hay que ir; devolver la ventaja (tiempo o puesto) no deja sanción ni aviso, el reloj casi se para mientras se levanta el pie y hay ocasión de devolver hasta 4 segundos (antes, desde 2 la sanción era directa); rebobinar a antes de una sanción quita también su cartel.
- V5 (30/12/2026): modo espectador (al quedar eliminado, al retirarse, al llegar a una sala con la carrera en marcha o sin correr), con piloto y cámara a elegir y un ojo que cuenta quién te mira; estrategia propia con la opinión del equipo; cinco diseños por vehículo, con nombre, para enviar a amigos o publicar en la comunidad; catorce ingenieros e ingenieras para la radio, con rapidez, tono y volumen; icono del aparato y del mando de cada uno en las salas; tutorial para quien empieza; charla con el equipo y música en carrera de serie; puntero propio en el ordenador; en el navegador se anuncia la aplicación y, dentro de ella, los avisos, hasta que se activan; mapa que se cambia con un toque; reglajes que explican qué ganas hacia cada lado, en el Mánager y en la charla con el equipo; aviso de combustible como mucho una vez por minuto; y en el móvil en vertical, el menú vuelve a llegar hasta Ajustes.
- V4.7 (30/12/2026): recompensas diarias con racha, cajas en 3D que se abren con gestos y dan pistas, monedas y tienda, pase mensual de 30 recompensas y desafíos del día renovados. 488 piezas que reunir: 73 acabados, 71 diseños, 66 cascos, 50 humos, 48 estelas, 32 celebraciones, 61 marcos y 87 títulos. Sin dinero real.
- V4.6 (30/12/2026): rebobinar funciona en boxes: en la entrada, en la calle, parado a medio cambio y a la salida, también en clasificación. El tiempo en boxes no gasta de los 20 segundos.
- V4.5 (30/12/2026): dificultad de la IA personalizada, con una barra del 1 al 120. Fácil, Media, Difícil y Leyenda no cambian (son el 25, 50, 75 y 100); de 100 a 120 los rivales llevan el mismo coche, pero frenan más tarde, salen antes de las curvas y apenas fallan; por debajo de 25 van más despacio también en las rectas. En carrera rápida, campeonato, eliminación, Caos, carrera de piloto, pantalla partida y salas.
- V4.4 (29/12/2026): avisos con el juego instalado y cerrado (mensajes, solicitudes, invitaciones, versiones nuevas y torneo), que llevan al chat, a la solicitud o a la sala, con contador en el icono; y circuitos propios que se pueden modificar (arrastrando la pista por cualquier punto, con deshacer e invertir el sentido, y cambiando longitud, relieve, anchura y entorno), guardar como otro y renombrar sin perder los tiempos.
- V4.3 (29/12/2026): amigos con nombre de usuario único, solicitudes, chat cifrado que espera a que el otro abra el juego, perfil, clasificación entre amigos, cara a cara, y diseños, estadísticas, logros, circuitos, resultados y retos para enseñar; invitación a la sala con un aviso y un botón, también en plena carrera; circuitos dibujados con permiso (solo ver, salas o uso libre), utilizables en salas y publicables en Comunidad; juego en español, inglés y francés; lista de pilotos con diferencias en segundos en el móvil, y panel de boxes del móvil en una tira fina que deja ver la pista.
- V4.2 (29/12/2026): la pista se moja y se seca poco a poco y se mide en porcentaje, con lluvia floja (intermedios) y fuerte (lluvia extrema); tiempo aleatorio; preparación con el equipo antes de salir (previsión, neumáticos, estrategia, combustible y reglajes), también en línea y a pantalla partida; línea de frenada recalculada con el agua, el neumático, el desgaste y los daños; flechas en el suelo hasta tu box y marcha atrás con cámara de maniobra; mapa ampliado de serie, que te sigue y gira, con zonas de frenada (el completo se elige en los ajustes), y solo música con ritmo en la pista.
- V4.1 (29/12/2026): ratón virtual con el mando (Y o △ lo enciende, la palanca izquierda lo mueve y A pulsa o arrastra); el coche y el circuito cambian según los señalas con la cruceta; el recuadro de la opción elegida ya no se pierde al cambiar de pestaña; vueltas y rivales en cuadrícula; flechas en la fila de coches, y el minijuego de boxes responde a la A; en carrera, la parada se pide y se elige (neumáticos, combustible y reparación) con la cruceta y A, también a pantalla partida, y el mando responde mientras el coche entra solo, en la parada y con la IA al volante.
- V4 (29/12/2026): rivales menos previsibles (cada piloto elige cómo toma cada curva), podio con trofeos y champán al acabar, torneo en línea todos los domingos, tu escudería del Mánager en carrera rápida y modos libres, diferencias en segundos medidas por puntos de paso como en la F1, menús nuevos con color y cartel para cada modo, pantallas propias para el móvil en vertical y en horizontal, y todo el juego manejable solo con mando.
- V3.7 (29/12/2026): clasificación nueva: Q1, Q2 y Q3 con todos los coches rodando de verdad (tráfico, banderas, eliminados, garaje y neumáticos; en MotoGP, con su formato), o una vuelta lanzada contra el fantasma de quien va primero en cada momento; se puede rebobinar, y es opcional que eso anule la vuelta; 52 temas de música en ocho estilos, con descarga opcional; el panel de música se abre por delante de la pausa.
- V3.6 (28/12/2026): modo Caos, con nueve poderes, para una persona, a pantalla partida y en línea; Momentos, quince situaciones ya montadas con tres estrellas cada una; resumen automático de la carrera con cámaras de televisión y cámara lenta, que se puede guardar en vídeo.
- V3.5 (28/12/2026): música en los menús, ocho temas de Kevin MacLeod con licencia CC BY 4.0, con volumen propio y lista a tu gusto; al empezar la carrera se quita o se queda más baja, según prefieras.
- V3.4 (28/12/2026): los rivales y tú aceleráis igual con el mismo coche (batería, DRS, combustible, turbo y rebufo con las mismas reglas); batería y DRS automáticos, que se pueden quitar en las ayudas; los rivales más rápidos se abren y adelantan en recta.
- V3.3 (28/12/2026): instalación desde el menú, con el juego entero descargado, sin conexión y con actualizaciones que solo bajan lo que cambia; calidad Máxima, con cielos y suelos en alta definición, para quien lo tenga descargado.
- V3.2 (28/12/2026): en la sala se ve si alguien anda por el menú, el garaje o Mánager; avisos de mensajes en cualquier pantalla; mientras se está en una sala no se puede empezar otra carrera sin abandonarla; arreglado el cambio de modo al crear una segunda sala.
- V3.1 (28/12/2026): arreglada la conexión en línea. Si dos redes no permiten la conexión directa, los datos pasan por una conexión de reserva; si la directa se corta en plena carrera, la reserva toma el relevo; y los avisos dicen qué ocurre de verdad, con un botón para actualizar el juego.
- V3 (28/12/2026): MotoGP, con los 22 pilotos de 2026, caídas y temporada completa con carrera corta y larga; 13 circuitos nuevos, 58 en total, con calles, edificios, bosques y agua sacados de mapas reales; mucho menos trabajo de dibujo por fotograma; flechas de proximidad a izquierda, derecha y atrás; dirección girando el mando; escuela de pilotaje con doce lecciones; dificultad que se adapta; retos con tu fantasma en Contrarreloj.
- V2.3 (28/12/2026): seis modos en el multijugador, en pantalla partida y en línea (carrera, campeonato, eliminación, contrarreloj, derrape y libre); los 45 circuitos revisados para que nada del decorado pise la pista.
- V2.2 (28/12/2026): los rivales se adelantan entre ellos; el color de cada neumático corresponde a su compuesto; en línea, quien lleva la sala puede expulsar, bloquear, cerrar la puerta o ceder el mando, y hay mensajes, votación de circuito, puntos y salida automática; calibración guiada para conducir inclinando el móvil.
- V2.1 (28/12/2026): todos los coches suenan con grabaciones de motores reales, con una voz para cada escudería de Fórmula 1; efectos reales de neumáticos, golpes, boxes y público; botón para escuchar cada motor en el garaje.
- V2 (28/12/2026): menú nuevo con vídeos; carrera de piloto, de la cantera a la Fórmula 1; modo Mánager con desarrollo, fichajes y carreras en directo desde el muro; escuderías y pilotos reales; trece coches modelados de nuevo; editor de forma, pintura, rótulos y calcomanías.
- V1.3 (28/12/2026): dos modos de conducción, Estándar y Simulación, con velocidades y reglas ajustadas a la realidad; ayudas que se quitan una a una, también en carrera; dirección y cámara más estables.
- V1.2 (28/12/2026): controles táctiles a medida, DRS y ERS en el móvil, portada diaria con retos y niveles, carrera que se guarda sola, copia del progreso e instalación como aplicación.
- V1.1 (28/12/2026): carreras más fluidas, prueba de rendimiento, gráficos personalizados, calidad Mínima y apartado de novedades.
- V1 (27/12/2026): el juego completo.

## Código original

La carpeta [fuente/](fuente/LEEME.md) contiene el código sin montar, los modelos de Blender, las herramientas de sonido y las pruebas, con las instrucciones para volver a construir el juego.

## Créditos y licencias

- Trece coches, la moto, pilotos y mecánicos: modelos propios hechos con Blender.
- Coche base de los demás: Car Concept, © DGG/Khronos, CC BY 4.0 (modificado).
- Sonido: 49 grabaciones reales con licencia Creative Commons; la autoría de cada una está en [licencias/sonidos.md](licencias/sonidos.md) y en los créditos del juego.
- Cielos, texturas y árboles: Poly Haven, CC0.
- Trazados: f1-circuits (MIT) y © colaboradores de OpenStreetMap, ODbL.
- Edificios, bosques, agua y calles: © colaboradores de OpenStreetMap, ODbL, a través de OpenFreeMap.
- Música: 46 temas de Kevin MacLeod ([incompetech.com](https://incompetech.com)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), y seis piezas clásicas grabadas por [Musopen](https://musopen.org), en dominio público; todas adaptadas; la lista está en [licencias/musica.md](licencias/musica.md) y en los créditos del juego.
- Color del terreno: [EOxCloudless](https://cloudless.eox.at), de EOX IT Services GmbH (contiene datos modificados de Copernicus Sentinel de 2016 y 2017), CC BY 4.0.
- Relieve: Terrain Tiles.
- Motor gráfico: three.js, MIT.
- Conexión directa: Trystero, © Dan Motzenbecker, MIT.
- Firmas y claves de los amigos: noble-secp256k1, © Paul Miller, MIT. Para preparar las traducciones se usa acorn, © Marijn Haverbeke y otros, MIT.
- Tipografías: Barlow y Barlow Condensed, SIL Open Font License 1.1.

Es un juego de aficionado, sin relación con la FIA, la Fórmula 1, MotoGP, Dorna, los circuitos que recrea ni las escuderías y pilotos que aparecen. Sus nombres se usan solo para identificarlos; su nivel y sus sueldos son estimaciones del juego. No incluye logotipos, y las marcas de las vallas y los patrocinadores son inventados.
