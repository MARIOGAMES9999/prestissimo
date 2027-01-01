// ───────────────────────── Novedades del juego ─────────────────────────
// Para anunciar una versión nueva basta con añadirla aquí arriba: la primera de la lista es la actual. La fecha va en año-mes-día
// y la imagen es un archivo de recursos/ sin la extensión. Durante sus primeros días se anuncia a pantalla completa al entrar.
const DIAS_ESTRENO = 5;
const NOVEDADES = [
  { v: '6.3', fecha: '2027-01-01', img: 'nov_6_3', titulo: 'Puesta a punto', lema: 'Repaso a fondo de todo el juego: más de sesenta errores menos, empezando por las caídas de la moto.', puntos: [
    ['Caídas de verdad', 'El piloto se suelta, rueda y resbala hasta quedarse en el suelo, con su propia sombra. La moto echa chispas a su lado.'],
    ['Boxes sin atascos', 'Con el box de al lado ocupado, los coches ya no se quedan esperando ni pasan por dentro del vecino.'],
    ['Partidas más seguras', 'Calendarios, dorsales, récords, campeonatos en línea y resultados se guardan bien también en los casos raros.'],
    ['Retrovisor, mandos y sonido', 'El retrovisor ya no pierde de vista al de detrás. Si se apaga el mando, la carrera se pausa, y en pausa no suena el motor.'],
  ] },
  { v: '6.2', fecha: '2027-01-01', img: 'nov_6_2', titulo: 'El menú, en movimiento', lema: 'Fuera los vídeos antiguos. Los de ahora están grabados con los circuitos, los coches y la luz de esta versión.', puntos: [
    ['Veintidós vídeos nuevos', 'Mónaco, Spa, Monza, Singapur, La Sarthe y muchos más, tal como se ven hoy en la pista.'],
    ['Cada modo enseña lo suyo', 'MotoGP, Caos, Resistencia, el podio, las cajas o la pantalla partida: lo señalas y ves de qué va.'],
    ['Más cámaras y más nitidez', 'Van en 1080p y cada uno corta entre varios planos: a ras de piano, a bordo, desde el aire o persiguiendo.'],
  ] },
  { v: '6.1', fecha: '2027-01-01', img: 'nov_6_1', titulo: 'Más mando en el muro', lema: 'En el Mánager decides la batería, la gasolina y si se repara. Y tus pilotos ya no se quedan como estaban.', puntos: [
    ['El ERS, en tu mano', 'Lo enciendes y lo apagas cuando quieras para cada piloto. Gasta batería y, si se queda a cero, se apaga solo. El DRS se abre automáticamente en todos los coches.'],
    ['Los daños se ven y pesan', 'Salen en la tarjeta y en la clasificación. Un roce apenas se nota; un golpe fuerte cuesta segundos por vuelta, también a los rivales.'],
    ['Reparar o seguir', 'En cada parada eliges si se repara. Cuanto más roto está el coche, más se tarda.'],
    ['La gasolina, a tu gusto', 'Eliges con cuántas vueltas sales y cuánto echas en la parada. También en las demás carreras, antes de salir.'],
    ['Pilotos que cambian', 'Su GRL sube o baja carrera a carrera según la edad y los resultados.'],
    ['Dos arreglos', 'Si anulas una parada antes de la entrada, el coche sigue en pista. Y la sección de Resistencia solo sale en su modo.'],
  ] },
  { v: '6', fecha: '2026-12-31', img: 'nov_6', titulo: 'De sol a sol', lema: 'Sales de día y llegas con los faros encendidos. Y ahora, además, corres contra todo el mundo y en liga con los tuyos.', puntos: [
    ['Resistencia, a relevos', 'De diez minutos a dos horas con dos pilotos. En cada parada decides quién se sube y, mientras conduce tu compañero, miras o aceleras el tiempo.'],
    ['Del día a la noche', 'Sales por la tarde, se pone el sol y acabas con los faros. También al revés, o un día entero en una sola carrera.'],
    ['Los golpes se ven', 'La chapa se marca donde te han dado, saltan piezas que se quedan en la pista y en boxes lo arreglan.'],
    ['Coche de seguridad y vuelta de formación', 'Si el accidente es grave, sale a pista, agrupa a todos y se relanza. Para lo leve sigue el virtual.'],
    ['Tabla mundial', 'Un tiempo por circuito y vehículo. Cada vuelta se comprueba volviéndola a correr, y puedes perseguir al fantasma del mejor.'],
    ['Clubes', 'Nombre, colores y una liga con tus amigos: un reto distinto cada semana y puntos durante ocho.'],
    ['Deshacer y rehacer en el garaje', 'Con dos botones o con Ctrl+Z y Ctrl+Y. Vale para todo lo que cambias en el vehículo, hasta para un diseño borrado.'],
    ['La calidad, desde la pausa', 'Cámbiala en plena carrera: el circuito se vuelve a montar y sigues justo donde estabas.'],
  ] },
  { v: '5.5', fecha: '2026-12-31', img: 'nov_5_5', titulo: 'Cada diseño, a su aire', lema: 'Lo que cambias en un diseño se queda en ese diseño. Y si no sabes por dónde empezar, el juego te propone uno.', puntos: [
    ['Cada diseño lleva lo suyo', 'Humo, estela, acabado, dibujo, casco y celebración se guardan solo en el diseño que llevas puesto. Los demás no cambian.'],
    ['Diseño aleatorio', 'En el garaje, un botón te propone un diseño con lo que tienes. Lo ves en 3D y, si no te convence, pides otro.'],
    ['Tú decides dónde va', 'Nada cambia hasta que te lo quedas: va a un hueco libre o en lugar del que llevas, y se puede deshacer.'],
    ['El casco, también en la moto', 'Los cascos de tu colección se ponen ahora en la MotoGP, además de en los Fórmula 1 y 2.'],
  ] },
  { v: '5.4', fecha: '2026-12-31', img: 'nov_5_4', titulo: 'Hasta que cruce el último', lema: 'La carrera ya no se corta cuando llegas tú: todos terminan de verdad. Y lo que has ganado se pone donde toca.', puntos: [
    ['Terminando la carrera', 'Si no te quedas a mirar, los demás siguen corriendo a toda velocidad hasta cruzar la meta. El resultado, el podio y la telemetría salen con los tiempos reales. También en el Mánager.'],
    ['Tu colección, en el garaje', 'Humos, estelas, acabados, diseños, cascos y celebraciones, junto al resto del diseño del coche.'],
    ['Marco y título, en tu perfil', 'Los eliges en tu perfil, dentro de Amigos, y ves cómo te verán los demás.'],
    ['Con varios dedos a la vez', 'En pantallas táctiles, el mapa, la clasificación y los demás botones responden aunque estés pisando el gas.'],
    ['Retrovisor y clasificación', 'El retrovisor viene puesto, no se esconde tras los botones y desaparece al terminar; se quita en la pausa. Y la clasificación del móvil se lee siempre, muevas lo que muevas.'],
  ] },
  { v: '5.3', fecha: '2026-12-31', img: 'nov_5_3', titulo: 'Se ve igual, pesa menos', lema: 'El juego dibuja lo mismo con un tercio menos de trabajo. Y Automática busca la mejor calidad que tu equipo mueve con fluidez.', puntos: [
    ['Optimizado por dentro', 'La imagen es la misma, pero la gráfica trabaja mucho menos: los coches lejanos, las sombras, los reflejos y el retrovisor ya no gastan en detalles que no se aprecian.'],
    ['Automática aprende de tu equipo', 'Mide tu gráfica antes de salir y en cada carrera, y sube o baja hasta dar con la mejor calidad que va fluida.'],
    ['Si eliges tú, mandas tú', 'Con cualquier otra calidad, el juego la respeta tal cual. Si prefieres que la recorte cuando tu equipo no llegue, actívalo en Ajustes.'],
    ['Informe más completo', 'En Ajustes, el informe de fluidez dice ahora cuánto tarda la gráfica, en qué se le va el tiempo y cómo ha ido cada tramo de la carrera.'],
  ] },
  { v: '5.2', fecha: '2026-12-31', img: 'nov_5_2', titulo: 'Cada uno en su sitio', lema: 'En línea, el coche de la otra persona está donde lo ves, incluso con mala conexión. Y el circuito entero se prepara antes de salir.', puntos: [
    ['Posiciones mucho más precisas', 'Los coches de los demás salían casi un metro por detrás de donde estaban. Ahora el error normal es de unos centímetros.'],
    ['Aguanta la mala conexión', 'Un mensaje perdido ya no hace esperar a los siguientes, y el juego calcula por dónde va cada persona según cómo traza ese punto. Si la señal es floja, el marcador te avisa.'],
    ['El circuito, repasado antes de salir', 'La primera carga recorre la pista entera con todas las cámaras: puede tardar hasta 30 segundos. Si tienes prisa, pulsa Empezar ya.'],
    ['Menos tirones en carrera', 'La resolución se decide antes de salir y la carrera se guarda poco a poco, sin que se note. En Ajustes puedes elegir cuánto se prepara y copiar un informe de fluidez.'],
    ['El tiempo, siempre a la vista', 'Debajo del mapa ves la previsión de lo que queda de carrera, por vueltas. Lo cercano es seguro; lo lejano puede cambiar. En el móvil se puede mover u ocultar.'],
    ['Carrera guardada, arreglada', 'Al seguir una carrera a medias, los rivales podían fallar y pararla. Ya no pasa.'],
    ['Para jugar juntos', 'Todas las personas de la sala tienen que tener esta versión: basta con recargar la página.'],
  ] },
  { v: '5.1', fecha: '2026-12-30', img: 'nov_5_1', titulo: 'Las mismas reglas para todos', lema: 'Con coche de seguridad, la IA va exactamente a tu ritmo. Y si devuelves la ventaja, ya no hay sanción.', puntos: [
    ['Coche de seguridad, igual para todos', 'La IA tiene tu misma velocidad límite en cada punto de la pista y no adelanta. Si se la salta, la sancionan como a ti.'],
    ['Sabes a cuánto ir', 'El marcador te dice la velocidad que lleva todo el mundo, si vas demasiado rápido y también si estás perdiendo tiempo de más.'],
    ['Devolver la ventaja cuenta', 'Si te sales, ganas tiempo o un puesto y lo devuelves, no hay segundos ni aviso. Mientras levantas el pie, el reloj casi se para.'],
    ['Rebobinar lo borra todo', 'Si vuelves a antes de una sanción, desaparecen la sanción y su cartel.'],
  ] },
  { v: '5', fecha: '2026-12-30', img: 'nov_5', titulo: 'A tu manera', lema: 'Tu estrategia, tu ingeniero y cinco diseños para cada vehículo. Y si te quedas fuera, la carrera se puede ver desde dentro.', accion: ['Ver mis diseños', () => { cierraNov(); entraModo('coches'); }], puntos: [
    ['Modo espectador', 'Si te eliminan, te retiras o llegas a una sala con la carrera en marcha, puedes verla: eliges a quién seguir y con qué cámara. En línea, el ojo te dice cuántas personas te están mirando a ti.'],
    ['Tu propia estrategia', 'Prepárala en la charla con tu equipo, vuelta a vuelta. Te dicen lo que piensan y la última palabra es tuya. La charla sale ahora antes de cada carrera; se quita donde siempre.'],
    ['Cinco diseños por vehículo', 'Cámbialos con un toque, ponles nombre, mándaselos a un amigo o publícalos en la comunidad.'],
    ['Tu ingeniero o ingeniera', 'Catorce personajes para la radio, con la rapidez, el tono y el volumen que quieras. El volumen también se cambia en pausa.'],
    ['En qué juega cada uno', 'En las salas, un icono te dice si está con móvil, tableta, ordenador, consola, mando o volante.'],
    ['Y además', 'Un tutorial para quien empieza, música también en carrera, el puntero del juego en el ordenador, el mapa se cambia con un toque, cada reglaje explica qué ganas hacia cada lado y el aviso de combustible ya no se repite.'],
  ] },
  { v: '4.7', fecha: '2026-12-30', img: 'nov_4_7', titulo: 'Hoy hay caja', lema: 'Cada día que entras, una caja que abres con tus manos. Y además, monedas, tienda, desafíos nuevos y un pase cada mes.', accion: ['Ver recompensas', () => { cierraNov(); pestana('premios'); }], puntos: [
    ['Tu racha diaria', 'Entra cada día y te espera una caja. La séptima es mejor y la del día 28, la del campeón. Si un día faltas, un protector salva la racha.'],
    ['Cajas que se abren de verdad', 'Suelta pestillos, quita la correa, afloja la tuerca y levanta la tapa. Cada gesto te da una pista: qué no es, de qué color es la luz, por qué letra empieza.'],
    ['488 piezas que reunir', 'Pinturas que se mueven, como magma, lluvia de código o bola de espejos; diseños para coches y motos, cascos, humo de colores, estelas de fuego o de rayos, celebraciones, marcos y títulos.'],
    ['Pase del mes', 'Treinta recompensas que se desbloquean con la experiencia que ganas corriendo. Enero trae Escarcha, y cada mes cambia el tema.'],
    ['Monedas y tienda', 'Se ganan en cada carrera. En la tienda ves exactamente lo que compras, con tres ofertas al día. No hay dinero de verdad en ninguna parte.'],
    ['Desafíos renovados', 'Uno fácil, uno medio y uno difícil cada día, entre 37 distintos. Puedes cambiar uno, y si superas los tres ganas otra caja.'],
  ] },
  { v: '4.6', fecha: '2026-12-30', img: 'nov_4_6', titulo: 'Vuelve atrás, también en boxes', lema: 'Rebobinar ya funciona en toda la parada: al entrar, con el coche en el gato y al salir. Si te has equivocado de neumático, tiene arreglo.', puntos: [
    ['En cualquier momento de la parada', 'Mantén pulsado Rebobinar en la entrada, en la calle de boxes, parado o a la salida, y suéltalo donde quieras seguir.'],
    ['Cambia de idea', 'Vuelve a antes de parar y elige otro neumático, otro combustible o cancela la parada. Los mecánicos deshacen lo que habían hecho.'],
    ['El tiempo en boxes no gasta', 'Se rebobinan hasta 20 segundos de pista, y lo que pasas en boxes no cuenta. Así llegas a antes de entrar aunque ya hayas salido.'],
    ['También en clasificación', 'En la calle de boxes, al salir del garaje y al volver. Una vez dentro del garaje, no.'],
  ] },
  { v: '4.5', fecha: '2026-12-30', img: 'nov_4_5', titulo: 'Del 1 al 120', lema: 'Pon a la IA justo donde la quieres: desde un paseo tranquilo hasta unos rivales a los que cuesta muchísimo ganar.', accion: ['Elegir mi nivel', () => { cierraNov(); entraModo('carrera'); $('nivel').scrollIntoView({ block: 'center' }); }], puntos: [
    ['Dificultad personalizada', 'En Dificultad, elige Personalizada y mueve la barra. Cuanto más bajo el número, más fácil; cuanto más alto, más difícil.'],
    ['Por encima de Leyenda', 'De 100 a 120 los rivales llevan el mismo coche y corren lo mismo en recta, pero frenan más tarde, salen antes de las curvas, apenas fallan y te devuelven los adelantamientos.'],
    ['Por debajo de Fácil', 'Del 1 al 24, los rivales van cada vez más despacio, también en las rectas. Perfecto para empezar o para jugar con los más pequeños.'],
    ['Las de siempre, igual', 'Fácil, Media, Difícil y Leyenda no cambian: en la barra son el 25, el 50, el 75 y el 100.'],
    ['En todas partes', 'En carrera rápida, campeonato, eliminación, Caos, carrera de piloto, pantalla partida y salas en línea.'],
    ['Cuanto más arriba, más experiencia', 'Una carrera en el nivel 120 da el doble que en Media.'],
  ] },
  { v: '4.4', fecha: '2026-12-29', img: 'nov_4_4', titulo: 'Te avisa aunque no juegues', lema: 'Con el juego instalado, las solicitudes, los mensajes y las invitaciones te llegan aunque esté cerrado. Y tus circuitos ya se pueden retocar.', accion: ['Activar los avisos', () => { cierraNov(); abreAvisos(); }], puntos: [
    ['Avisos con el juego cerrado', 'Te piden amistad, te escriben, te invitan a una sala o te aceptan, y te enteras por el teléfono o el ordenador. Hace falta tener el juego instalado y activarlos. Según el dispositivo, llegan al momento o cuando el sistema revisa el juego.'],
    ['Un toque y dentro', 'El aviso te lleva al chat, a la solicitud o directamente a la sala. Y el icono del juego lleva la cuenta de lo que tienes sin leer.'],
    ['Versiones nuevas', 'Cuando sale una actualización, también te avisa, y al abrir el juego ya la tienes puesta.'],
    ['Tú decides cuáles', 'Mensajes, solicitudes, invitaciones, actualizaciones y torneos se activan por separado en Amigos, en tu cuenta. Van cifrados: por el camino nadie puede leerlos.'],
    ['Modifica tus circuitos', 'Agarra la pista por cualquier punto y arrástrala. También cambian longitud, relieve, anchura y entorno, y se puede deshacer o invertir el sentido.'],
    ['Cámbiales el nombre', 'Con un botón en la ficha del circuito, sin perder tus tiempos.'],
  ] },
  { v: '4.3', fecha: '2026-12-29', img: 'nov_4_3', titulo: 'Mejor con amigos', lema: 'Añádelos por su nombre de usuario, chatea, enséñales lo tuyo y llámalos a tu sala con un toque. Y ahora, en tres idiomas.', accion: ['Abrir amigos', () => { cierraNov(); abreAmigos(); }], puntos: [
    ['Tu nombre de usuario', 'Único y solo tuyo: con él te añaden. Aparte va tu nombre en el juego, el que se ve en pista. Sin correo ni contraseña.'],
    ['Un chat que espera', 'Va cifrado y llega aunque tu amigo no esté jugando. Verás si lo ha recibido y si lo ha leído, y podrás responder a un mensaje concreto o reaccionar.'],
    ['Enséñaselo', 'Tu coche o tu escudería del Mánager, con foto y en 3D, tus estadísticas, tus logros, un resultado o un tiempo para que corra contra tu fantasma.'],
    ['Vente a mi sala', 'Pulsa «Invitar a correr» y a tu amigo le sale un aviso con el botón Entrar, esté donde esté. Si ves que ya está en una sala, únete tú.'],
    ['Tus circuitos salen de casa', 'Tú decides: solo verlo, usarlo en salas o uso libre. Los de uso libre se pueden publicar en Comunidad para que corra en ellos cualquiera.'],
    ['Entre vosotros', 'Perfil de cada amigo comparado con el tuyo, cara a cara en línea y clasificación con los tiempos de todos en cada circuito.'],
    ['Español, inglés y francés', 'Cambia el idioma en el menú principal o en Ajustes. También la radio del ingeniero.'],
    ['Posiciones en el móvil', 'En carrera ya ves quién va delante y detrás y a cuántos segundos. Toca la lista para desplegarla entera.'],
    ['Boxes sin tapar la pista', 'En el móvil, el panel de boxes es ahora una tira fina. Tócala para cambiar neumáticos, combustible o reparación, y se recoge sola.'],
  ] },
  { v: '4.2', fecha: '2026-12-29', img: 'nov_4_2', titulo: 'Mira al cielo', lema: 'La lluvia llega poco a poco, se mide en porcentaje y cada nivel de agua pide su neumático.', accion: ['Correr con tiempo aleatorio', () => { cierraNov(); entraModo('carrera'); CFG.ambiente = 'aleatorio'; guarda(); $('ambiente').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === 'aleatorio')); pestana('carrera'); }], puntos: [
    ['La pista, en porcentaje', 'Bajo el mapa verás «100 % seca» o «Mojada 35 %», si sube o baja, y el neumático que toca. El agarre cae a la vez que sube el agua, sin sustos.'],
    ['Lluvia floja y lluvia fuerte', 'Hasta el 20 % aguantan los de seco. Entre el 20 y el 64 %, intermedios. Por encima, lluvia extrema. Al secarse, al revés.'],
    ['Tiempo aleatorio', 'Puede empezar seco o lloviendo, cambiar varias veces o no cambiar nunca. Tus rivales tampoco lo saben seguro.'],
    ['Antes de salir, con tu equipo', 'Unos segundos para ver la previsión y elegir neumáticos, estrategia, combustible y reglajes. También en línea, donde se sale cuando todos están listos, y a pantalla partida, cada uno con su mando.'],
    ['Frenadas que se adaptan', 'La línea de frenada se recalcula con la lluvia, el tipo de neumático, su desgaste y los daños. Y el desgaste ahora quita más agarre.'],
    ['Tu box, bien señalado', 'Flechas en el suelo hasta tu plaza. Si te pasas, mantén el freno para dar marcha atrás: la cámara sube para que lo veas todo.'],
    ['Mapa que te sigue', 'Ahora va ampliado, gira contigo y marca en rojo las zonas de frenada. Si prefieres el circuito completo, ponlo en los ajustes; también cambia al tocarlo, con la K o con la cruceta izquierda.'],
    ['Música de carrera', 'En la pista solo suenan temas con ritmo. La clásica se queda para el menú, salvo que la pongas tú.'],
  ] },
  { v: '4.1', fecha: '2026-12-29', img: 'nov_4_1', titulo: 'Un ratón en tu mando', lema: 'Elegir coche, circuito y ajustes con el mando es ahora mucho más fácil.', accion: ['Probarlo en el garaje', () => { cierraNov(); entraModo('carrera'); pestana('coche'); }], puntos: [
    ['Ratón virtual', 'Pulsa Y (△ en PlayStation) y aparece un cursor que mueves con la palanca izquierda. Con A pulsas o arrastras, y se queda activado hasta que lo quites.'],
    ['Lo que señalas es lo que eliges', 'Con la cruceta, el coche y el circuito cambian al momento. Pulsa A y pasas al siguiente paso.'],
    ['Siempre sabes dónde estás', 'Al cambiar de pestaña desaparecía el recuadro que marca la opción elegida. Ya no.'],
    ['Menos pasos', 'Las vueltas y los rivales se eligen en una cuadrícula, y la fila de coches tiene flechas a los lados, también para el ratón de siempre.'],
    ['Boxes con la cruceta', 'Arriba pide la parada y abre el panel. Eliges neumáticos, combustible y reparación con la cruceta, A marca y B lo cierra. También puedes pedirla desde la pausa, y funciona a pantalla partida.'],
    ['El mando no se duerme', 'Ahora responde mientras el coche entra solo en boxes, durante la parada y con la IA al volante. Y también en el minijuego de boxes del Mánager.'],
  ] },
  { v: '4', fecha: '2026-12-29', img: 'nov_4', titulo: 'Al podio', lema: 'Rivales con ideas propias, un torneo cada domingo, tu escudería en cualquier carrera y el juego entero con otra cara.', accion: ['Ver el torneo del domingo', () => { cierraNov(); entraModo('torneo'); }], puntos: [
    ['Rivales imprevisibles', 'Ya no van sobre raíles: cada piloto apura, se abre, cierra la puerta o busca otra trazada, y de vez en cuando se pasa de frenada.'],
    ['Podio y celebraciones', 'Parque cerrado, trofeos, banderas y champán al acabar cada carrera. Elige tu celebración, o sáltatelo con un botón.'],
    ['Torneo del domingo', 'Una carrera larga por internet, con otro circuito y otro coche cada semana. Tu mejor vuelta decide la parrilla y el puesto, el premio.'],
    ['Tu escudería, donde quieras', 'El equipo del Mánager también corre en carrera rápida y en los modos libres, con el nivel que tenga en ese momento.'],
    ['Diferencias de verdad', 'Los segundos con cada rival se miden como en la Fórmula 1: el tiempo que pasa entre un coche y otro por el mismo punto.'],
    ['Otra cara, en cualquier pantalla', 'Cada modo estrena color y cartel propios. Todo se adapta al móvil, en vertical y en horizontal, y se maneja entero con un mando.'],
  ] },
  { v: '3.7', fecha: '2026-12-29', img: 'nov_3_7', titulo: 'La pole se gana', lema: 'Clasificación nueva de principio a fin, y más de dos horas y media de música.', accion: ['Probar la clasificación', () => { cierraNov(); CFG.clasif = CFG.clasif || 2; guarda(); pintaClasif(); entraModo('carrera'); }], puntos: [
    ['Q1, Q2 y Q3 de verdad', 'Los 22 coches salen, calientan, lanzan su vuelta y vuelven a boxes. Hay tráfico, banderas, pista que mejora y seis eliminados en cada corte.'],
    ['O una vuelta lanzada', 'Una sola oportunidad contra el fantasma de quien va primero en cada momento. Puede cambiar de coche varias veces en la misma vuelta.'],
    ['Tu garaje', 'Elige neumáticos y cuándo salir, mira a los rivales por televisión y acelera el reloj. También puedes rebobinar, y tú decides si eso anula la vuelta.'],
    ['52 temas de música', 'Sintetizadores, rock, funk, latina, cine y hasta clásica a toda prisa. Elige tus estilos en Música, que ahora también se abre bien desde la pausa.'],
  ] },
  { v: '3.6', fecha: '2026-12-28', img: 'nov_3_6', titulo: 'Se desata el caos', lema: 'Poderes en la pista, momentos de infarto y tu propio resumen de televisión.', accion: ['Jugar en modo Caos', () => { cierraNov(); entraModo('caos'); }], puntos: [
    ['Modo Caos', 'Recoge cápsulas y usa nueve poderes: turbo, escudo, aceite, onda, cohete, apagón, fantasma, imán y barro. Tú solo, a pantalla partida o por internet.'],
    ['Momentos', 'Quince situaciones límite ya montadas: la última vuelta en Monza, sin alerón en Silverstone, el diluvio en Interlagos… Tres estrellas en cada una.'],
    ['El resumen de tu carrera', 'Al terminar, el juego monta solo los mejores momentos, con cámaras de televisión, cámara lenta y rótulos.'],
    ['Guárdalo en vídeo', 'Con un botón, el resumen se convierte en un vídeo para guardar o compartir con quien quieras.'],
  ] },
  { v: '3.5', fecha: '2026-12-28', img: 'nov_3_5', titulo: 'Prestissimo ya tiene música', lema: 'Ocho temas para los menús, y tú decides si te acompañan en la pista.', accion: ['Elegir la música', () => { cierraNov(); abreMusica(); }], puntos: [
    ['Música hasta el semáforo', 'Suena en el menú, el garaje, el Mánager y la parrilla. Ocho temas de sintetizador, baile, funk y guitarra, en orden aleatorio.'],
    ['En carrera, a tu gusto', 'Cuando empieza la carrera, la música se quita y mandan los motores. Si la prefieres de fondo, puedes dejarla más baja.'],
    ['Tú pinchas', 'Cambia de tema, ajusta su volumen aparte y desmarca los que no te gusten. Está en Música, en el menú y también en la pausa.'],
    ['Con licencia libre', 'Son temas de Kevin MacLeod con licencia Creative Commons. Sus créditos están en la ventana de música y en Palmarés.'],
  ] },
  { v: '3.4', fecha: '2026-12-28', img: 'nov_3_4', titulo: 'De igual a igual', lema: 'Mismo coche, misma aceleración. Y ahora también se adelanta en la recta.', accion: ['Correr una carrera', () => { cierraNov(); entraModo('carrera'); }], puntos: [
    ['La misma aceleración', 'Los rivales usaban la batería y el DRS solos, y en Simulación no cargaban con el combustible. Ahora todos corren con las mismas reglas.'],
    ['Batería y DRS automáticos', 'Se usan solos en las rectas, igual que hacen ellos. Si prefieres pulsar tú los botones, quítalos en Ayudas a la conducción.'],
    ['Te adelantan en la recta', 'Si un rival llega más rápido, se abre a un lado y te pasa sin levantar el pie, en vez de quedarse detrás hasta la frenada.'],
  ] },
  { v: '3.3', fecha: '2026-12-28', img: 'nov_3_3', titulo: 'Instala el juego', lema: 'Entero en tu equipo, con su icono y en alta definición.', accion: ['Ver cómo se instala', () => { cierraNov(); abreInstala(); }], puntos: [
    ['Desde el propio menú', 'Entra en «Instalar el juego» y tendrás Prestissimo aparte, en su ventana y con su icono.'],
    ['Todo descargado', 'Baja una sola vez y ya no espera a internet: puedes jugar sin conexión. Las actualizaciones solo traen lo que cambia.'],
    ['Calidad Máxima', 'Cielos y suelos en alta definición, sombras más finas y más árboles, hierba y detalle a lo lejos. Solo con el juego descargado.'],
    ['Tú eliges la calidad', 'Al abrirlo instalado, escoges cómo se ve. Y una prueba te dice hasta dónde llega tu equipo.'],
  ] },
  { v: '3.2', fecha: '2026-12-28', img: 'nov_3_2', titulo: 'La sala, contigo', lema: 'Pasea por el menú sin perderte nada de lo que pasa en tu sala.', accion: ['Jugar en línea', () => { cierraNov(); entraModo('multi'); vistaMulti('red'); }], puntos: [
    ['Sabes dónde anda cada uno', 'Si alguien se va al menú, al garaje o a Mánager, lo ves en su nombre, donde pone «Preparado» o «Aún no».'],
    ['Mensajes estés donde estés', 'Te llega un aviso con lo que te han escrito. Púlsalo y vuelves a la sala.'],
    ['Una sola carrera a la vez', 'Mientras estés en una sala no puedes empezar otra carrera por tu cuenta: el juego te pregunta si quieres volver o abandonarla.'],
    ['Cambiar de modo, arreglado', 'Al crear una segunda sala, los botones de «Qué corréis» no hacían nada. Ya funcionan siempre.'],
  ] },
  { v: '3.1', fecha: '2026-12-28', img: 'nov_3_1', titulo: 'En línea, sin excusas', lema: 'Arreglada la conexión con las salas de otras personas.', accion: ['Jugar en línea', () => { cierraNov(); entraModo('multi'); vistaMulti('red'); }], puntos: [
    ['Entrar desde cualquier red', 'Si vuestras redes no permiten la conexión directa, el juego pasa solo a una conexión de reserva y podéis correr igual.'],
    ['Si algo se corta, sigue', 'Cuando la conexión directa se cae a mitad de carrera, la reserva toma el relevo.'],
    ['Avisos que dicen la verdad', 'Ahora sabes si el código no existe, si tu red bloquea las salas o si alguien tiene otra versión, con un botón para actualizar.'],
  ] },
  { v: '3', fecha: '2026-12-28', img: 'nov_3', titulo: 'Llega MotoGP', lema: 'Y los circuitos se levantan como son: con sus calles, sus bosques y sus edificios.', accion: ['Correr en MotoGP', () => { cierraNov(); CFG.coche = 'motogp'; guarda(); ponModelo(); entraModo('carrera'); }], puntos: [
    ['MotoGP al completo', 'Los 22 pilotos de 2026 con sus dorsales, motos que se tumban de verdad, caídas, caballitos y la temporada entera, con carrera corta y larga. Y trece circuitos nuevos.'],
    ['Los circuitos, como en la vida real', 'Edificios, bosques, lagos, puertos y calles sacados de mapas reales en los 58 trazados. Con la esfera de Las Vegas, Marina Bay, la noria de Suzuka o el óvalo viejo de Monza.'],
    ['Más detalle y más fluido', 'Se ve mucho más y se dibuja mucho menos: una carrera llena en Mónaco dibuja menos de la tercera parte de triángulos que antes.'],
    ['Flechas de proximidad', 'A izquierda, derecha y atrás. Casi transparentes si el rival está lejos, rojo pleno si estás a punto de tocarlo.'],
    ['Conduce girando el mando', 'En la web del juego, con mandos de PlayStation y Switch y un ordenador con Chrome, Edge u Opera. El juego detecta si el tuyo tiene sensor y te ayuda a calibrarlo.'],
    ['Escuela de pilotaje', 'Doce lecciones con un instructor que te avisa en directo y, al acabar, te dice qué hiciste distinto.'],
    ['Rivales a tu medida y retos entre amigos', 'La dificultad puede adaptarse a ti carrera a carrera. Y en Contrarreloj puedes retar a quien quieras con tu fantasma.'],
  ] },
  { v: '2.3', fecha: '2026-12-28', img: 'nov_2_3', titulo: 'Seis maneras de picarse', lema: 'Elegid modo en el multijugador, en la misma pantalla o por internet.', accion: ['Jugar con amigos', () => { cierraNov(); entraModo('multi'); }], puntos: [
    ['Elige a qué jugáis', 'Carrera, campeonato, eliminación, contrarreloj, derrape o conducción libre. Hasta cuatro en casa y ocho por internet.'],
    ['Campeonatos con amigos', 'Tres, cinco u ocho circuitos al azar, o una de las copas. Los puntos se guardan carrera a carrera hasta que hay campeón.'],
    ['Eliminación y derrape, entre varios', 'Quien cae se queda mirando a los demás. En contrarreloj y derrape nadie choca con nadie.'],
    ['Todo a mano', 'Circuito, duración, rivales y reglas se eligen en el mismo panel, y solo aparecen los ajustes que tocan.'],
    ['La pista, siempre despejada', 'Ni gradas ni césped en mitad del asfalto: los 45 circuitos revisados metro a metro, y una revisión automática que también cuida los tuyos.'],
  ] },
  { v: '2.2', fecha: '2026-12-28', img: 'nov_2_2', titulo: 'Ahora pelean todos', lema: 'Los rivales también se adelantan entre ellos, y en línea la sala es tuya.', accion: ['Correr una carrera', () => { cierraNov(); entraModo('carrera'); }], puntos: [
    ['Adelantamientos entre rivales', 'Aguantan en el rebufo, salen en la recta y rematan en la frenada. Cada piloto tiene sus rachas, y la clasificación deja coches rápidos fuera de sitio.'],
    ['El color del neumático, de verdad', 'Rojo, amarillo, blanco, verde o azul según el compuesto que lleva cada coche, también al parar en boxes, en las repeticiones y en el garaje.'],
    ['Una sala con normas', 'Quien la lleva puede expulsar, bloquear para siempre, cerrar la puerta o ceder el mando.'],
    ['Antes de la carrera', 'Escribíos en la sala y en la parrilla, votad el circuito, sumad puntos entre carreras y salid solos cuando todos estéis preparados.'],
    ['Inclinar el móvil, calibrado a tus manos', 'Tres pasos y el volante aprende tu postura, tu recorrido a cada lado y tu pulso. El centro se toma en el semáforo.'],
  ] },
  { v: '2.1', fecha: '2026-12-28', img: 'nov_2_1', titulo: 'Cierra los ojos y sabrás cuál es', lema: 'Todos los coches suenan con grabaciones de motores reales.', accion: ['Escuchar los motores', () => { cierraNov(); entraModo('coches'); }], puntos: [
    ['Motores de verdad', 'Dieciséis motores hechos con grabaciones reales: del V10 de Schumacher en Suzuka a los camiones de Le Mans.'],
    ['Cada Fórmula 1, con su voz', 'Once escuderías, once sonidos: el Honda petardea, el Audi rasga y el Mercedes suena limpio.'],
    ['Escúchalos en el garaje', 'Un botón arranca el motor y lo lleva hasta el corte. Si diseñas tu Fórmula 1, eliges qué motor monta.'],
    ['El circuito también suena', 'Neumáticos, grava, muros, pistolas de boxes, lluvia y público reales. En la cámara de televisión, los coches pasan de largo.'],
  ] },
  { v: '2.0', fecha: '2026-12-28', img: 'nov_2_0', titulo: 'Tu historia empieza aquí', lema: 'Hazte un nombre al volante o levanta tu propia escudería.', accion: ['Empezar mi carrera de piloto', () => { cierraNov(); abreHub('pil'); }], puntos: [
    ['Carrera de piloto', 'De la cantera a la Fórmula 1, carrera a carrera: objetivos, ofertas, prensa, rivales y talentos.'],
    ['Mánager', 'Diseña tu monoplaza, ficha, desarrolla y dirige cada gran premio en directo desde el muro de boxes.'],
    ['Escuderías y pilotos reales', 'Los once equipos de Fórmula 1 y los once de Fórmula 2, con sus colores y dorsales. También en la carrera rápida.'],
    ['Coches modelados de nuevo', 'Trece coches rehechos pieza a pieza, además de pilotos, mecánicos y ruedas. Y cada box, con los colores de su escudería.'],
    ['Tu sello en el coche', 'Forma, pintura, rótulos y casco. Y calcomanías con tus propias imágenes.'],
  ] },
  { v: '1.3', fecha: '2026-12-28', img: 'nov_1_3', titulo: 'Tú eliges: Estándar o Simulación', lema: 'Dos maneras de conducir, y las dos a tu medida.', accion: ['Probar la Simulación', () => { cierraNov(); eligeFis('sim'); pestana('carrera'); }], puntos: [
    ['Simulación', 'Velocidades, frenadas, peso y temperaturas ajustados a los reales. Y el DRS, solo en su zona y a menos de un segundo.'],
    ['Ayudas a tu gusto', 'En Simulación empiezas con todas y quitas las que quieras, una a una y hasta en plena carrera: freno al girar, ABS, tracción…'],
    ['Estándar más sereno', 'Dirección sin latigazos, cámara estable y coches que ya no salen despedidos al tocarse.'],
    ['También con amigos', 'Elige el modo en tus carreras, a pantalla partida y en las salas en línea.'],
  ] },
  { v: '1.2', fecha: '2026-12-28', img: 'nov_1_2', titulo: 'Tu móvil, tus mandos', lema: 'Controles táctiles a tu gusto y un motivo para correr cada día.', get accion() { return conTactil() ? ['Elegir mis controles', () => { cierraNov(); CTL.disp = 'tac'; abreControles(); }] : ['Ver los retos de hoy', () => { cierraNov(); pestana('hoy'); }]; }, puntos: [
    ['Controles táctiles a medida', 'Elige entre flechas, barra o inclinar el móvil. Después arrastra, agranda u oculta cada botón.'],
    ['DRS y ERS en el móvil', 'Los coches que los llevan ya tienen sus dos botones, con la batería siempre a la vista.'],
    ['Algo nuevo cada día', 'Carrera rápida, retos del día y de la semana, objetivos, niveles y pinturas que se ganan corriendo.'],
    ['Tu carrera no se pierde', 'Se guarda sola: si te llaman o cierras el juego, la sigues donde estaba. Y puedes llevar tu progreso a otro aparato.'],
  ] },
  { v: '1.1', fecha: '2026-12-28', img: 'nov_1_1', titulo: 'Más fluido y a tu medida', lema: 'El juego pide menos a tu equipo y ahora decides tú cómo se ve.', accion: ['Probar mi equipo', () => { cierraNov(); pestana('carrera'); abreGraficos(); $('gTodas').focus(); }], puntos: [
    ['Carreras más fluidas', 'El movimiento es más suave, sobre todo en pantallas de 120 o 144 Hz, y ya no hay parón al empezar la carrera.'],
    ['Prueba de rendimiento', 'En uno o dos minutos sabrás qué calidad gráfica le va mejor a tu equipo.'],
    ['Gráficos personalizados', 'Quince ajustes para dejarlo a tu gusto: resolución, sombras, humo, árboles, público y más.'],
    ['Pensado para cualquier equipo', 'Nueva calidad Mínima, límite de imágenes por segundo y humo más ligero al frenar.'],
  ] },
  { v: '1', fecha: '2026-12-27', img: 'nov_1', titulo: 'Arranca Prestissimo', lema: 'El juego completo: elige coche, elige circuito y a correr.', puntos: [
    ['18 coches y 45 circuitos reales', 'De los karts a los monoplazas, con pintura y preparación a tu gusto. También puedes dibujar tu propio circuito.'],
    ['Seis formas de jugar', 'Carrera, campeonato, eliminación, contrarreloj, derrape y conducción libre.'],
    ['Multijugador', 'Hasta cuatro personas en el mismo dispositivo, o en línea con salas públicas y privadas.'],
    ['Carreras de verdad', 'Paradas en boxes, desgaste de neumáticos, límites de pista con sanciones, lluvia, noche y clima cambiante.'],
    ['Para revivirlo', 'Repeticiones, modo foto, rebobinado, récords y logros.'],
  ] },
];
const fechaNov = f => f.split('-').reverse().join('/'), diasDe = f => { const [a, m, d] = f.split('-').map(Number), h = new Date(); return Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(a, m - 1, d)) / 864e5); };
const reciente = n => diasDe(n.fecha) <= DIAS_ESTRENO, novVista = () => LS.lee('nov', '') === NOVEDADES[0].v;
const puntosNov = n => n.puntos.map(([t, x]) => { const l = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = t; s.textContent = x; l.append(b, s); return l; });
let focoNov = null;
function marcaNov() { $('novV').textContent = 'V' + NOVEDADES[0].v; $('novP').hidden = novVista(); $('btnNov').setAttribute('aria-label', `Novedades del juego. Versión ${NOVEDADES[0].v}${novVista() ? '' : ', sin leer'}`); }
function abreNovedades() {
  $('estreno').hidden = true; const L = $('novL'); L.textContent = ''; for (const [i, n] of NOVEDADES.entries()) {
    const a = document.createElement('article'), im = document.createElement('img'), c = document.createElement('div'), p = document.createElement('p'), b = document.createElement('b'), h = document.createElement('h3'), u = document.createElement('ul'); im.src = DATOS[n.img]; im.alt = ''; im.width = 1280; im.height = 640; p.className = 'novF'; b.textContent = 'V' + n.v; p.append(b, fechaNov(n.fecha)); if (!i && reciente(n)) { const e = document.createElement('em'); e.textContent = 'Nueva'; p.append(e); } h.textContent = n.titulo; u.className = 'novP'; u.append(...puntosNov(n)); c.append(p, h, u); a.append(im, c); L.append(a);
  }
  LS.pon('nov', NOVEDADES[0].v); marcaNov(); $('novedades').hidden = false; $('novX').focus();
}
// Anuncio a pantalla completa: solo en los primeros días, una vez por jugador, y nunca delante de una invitación
function estrena() { const n = NOVEDADES[0]; if (!reciente(n) || novVista() || J.estado !== 'menu' || typeof codigoEnlace === 'function' && codigoEnlace()) return; muestraEstreno(n); }
function muestraEstreno(n) {
  $('esI').src = DATOS[n.img]; $('esV').textContent = 'Actualización V' + n.v; $('esT').textContent = n.titulo; $('esL').textContent = n.lema; const u = $('esP'); u.textContent = ''; u.append(...puntosNov(n)); const a = $('esAcc'); a.hidden = !n.accion; if (n.accion) { a.textContent = n.accion[0]; a.onclick = n.accion[1]; } $('estreno').hidden = false; $('esIr').focus({ preventScroll: true });
}
function cierraNov() { $('estreno').hidden = $('novedades').hidden = true; LS.pon('nov', NOVEDADES[0].v); marcaNov(); focoNov?.focus?.(); focoNov = null; }
function enlazaNovedades() {
  marcaNov(); $('btnNov').onclick = () => { focoNov = $('btnNov'); abreNovedades(); }; $('novX').onclick = $('esIr').onclick = cierraNov; $('esTo').onclick = abreNovedades; for (const k of ['estreno', 'novedades']) $(k).onclick = e => { if (e.target === $(k)) cierraNov(); };
  addEventListener('keydown', e => { const d = !$('estreno').hidden ? $('estreno') : !$('novedades').hidden ? $('novedades') : null; if (!d) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); cierraNov(); } else if (e.key === 'Tab') { const B = [...d.querySelectorAll('button:not([hidden])')], i = B.indexOf(document.activeElement), s = e.shiftKey ? -1 : 1; e.preventDefault(); B[(i + s + B.length) % B.length].focus(); } }, true);
}
