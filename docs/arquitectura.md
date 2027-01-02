# Arquitectura

## Carpetas

```
src/
  app/        arranque, rutas, barra inferior y transiciones entre pantallas
  core/       lo que no depende de ninguna pantalla
    db/       base de datos (Dexie), esquema y preferencias
    backup/   exportar, validar y restaurar copias
    pwa/      instalación, actualizaciones y almacenamiento persistente
    lib/      fechas, unidades de peso, textos y formatos
  design/     sistema de diseño: tokens, movimiento y componentes
  features/   una carpeta por funcionalidad
```

Una funcionalidad puede tener `domain/` (reglas puras, con pruebas), `data/` (Dexie) y `ui/`. Mientras sea pequeña, basta con sus archivos en la raíz de la carpeta. `design/` y `core/` no importan nada de `features/`.

## Reglas que protegen los datos

1. **Una versión publicada de la base no se edita.** Cada cambio añade `this.version(n + 1)` en `core/db/database.ts`, con `.upgrade()` si hay que transformar datos.
2. **La base se llama `growfit-db`.** Todas las webs de `olgariart-app.github.io` comparten almacenamiento, así que el nombre no puede repetirse ni cambiar.
3. **Las copias recorren todas las tablas** automáticamente. Una copia de un esquema antiguo se restaura sobre el actual: si una versión futura transforma datos, `parseBackup` debe aplicar la misma transformación. Una copia más nueva que la app se rechaza.
4. **Restaurar es una sola transacción.** O entra todo o no cambia nada.
5. **Las preferencias se leen mezcladas con sus valores por defecto**, de modo que un campo nuevo no requiere migración.

## Entrenamientos

- **Biblioteca:** `features/exercises/catalog` viaja con la app; la tabla `exercises` solo guarda los propios. El `id` coincide con el nombre del dibujo en `public/exercises` (`<id>-1.svg`, `<id>-2.svg`). Un `id` publicado no se cambia: rutinas e historial lo usan.
- **Foto de perfil:** fila `photo` de `settings`, como texto para que entre en las copias. Guarda la foto reducida, el recorte y el encuadre, así se puede volver a encuadrar.
- **Datos de ejemplo:** solo aparecen después de «Borrar todos los datos» (`features/examples`). Cada fila lleva `example: true` y Inicio lo avisa mientras quede alguna. Quitarlos borra solo las filas marcadas. Una tabla nueva con ejemplos debe admitir ese campo.
- **Versiones nuevas:** al abrir la app entran solas. Si ya se ha tocado la pantalla, sale un aviso, porque recargar podría perder un texto a medias (`core/pwa/updates.tsx`).
- **Dibujos:** se pintan como máscara CSS para tomar el color del tema. Tienen licencia CC BY-SA 4.0 y los créditos de Perfil son obligatorios.
- **Sesión:** cada toque se escribe en la base (`updateSession`, leer y guardar en una transacción). La sesión en curso es la que no tiene `finishedAt`; solo puede haber una.
- **Descanso:** se guarda la hora de fin, no una cuenta atrás. Por eso sigue bien tras cambiar de app o recargar.
- **Series que cuentan:** hechas y normales (`effectiveSets`). Las de calentamiento no entran en volumen, récords ni series por semana.
- **Series por músculo:** 1 para el principal y 0,5 para cada secundario.
- **Subir de peso** (`session/domain/suggest.ts`): progresión doble con prioridad para la carga. Con el rango habitual (8 a 10, hasta 12) recomienda subir al completar 12 en todas las series de trabajo con el mismo peso, o 10 en todas durante dos sesiones seguidas. Tras subir, el objetivo vuelve a 8. No recomienda subir si la última serie fue al límite. Dos sesiones seguidas por debajo del mínimo, propone bajar. Fuerza (menos de 8) y resistencia (más de 12) usan su propio rango. Es una recomendación: la sesión se prepara con el peso anterior y solo cambia al aceptarla (`SessionExercise.advice`).
- **Mensaje de Progreso** (`progress/domain/highlight.ts`): sale solo de lo apuntado. Marcas de peso y fuerza estimada (fórmula de Epley, mínimo dos ejercicios de la zona) en las últimas cuatro semanas; volumen y tiempo frente a los mismos días del mes anterior, con tres sesiones o más en cada lado. Por debajo del 3 % no se cuenta como mejora. Cambia cada día entre las más relevantes y, si no hay ninguna, habla de constancia.
- **Actividades por confirmar** (`activities/domain/pending.ts`): la actividad planificada para hoy o ayer se pregunta en Inicio. «Sí» guarda una sesión normal con lo habitual; «No» guarda `dayPlans.skippedId` y ninguna sesión. Nada se apunta sin respuesta.
- **Diseñador** (`designer/domain/design.ts`): reglas fijas y sin azar. Plantilla según los días, un ejercicio por hueco con puntuación y corte por duración.
- **Otras actividades:** una actividad guardada es una `Routine` con `activity` y sin ejercicios, y una hecha es una `Session` con `activity`. Así se planifican, cuentan para el objetivo y salen en los calendarios sin código aparte, y no suman series ni volumen.
- **Qué toca un día:** `routineOn` mira primero `dayPlans` (cambio de una fecha; `null` es descanso) y después `schedule` (todas las semanas). Asignar un día de la semana borra sus cambios sueltos de hoy en adelante.
- **Plantillas:** `features/templates/domain` guarda solo ids de ejercicio; series y repeticiones salen del perfil al añadirlas.
- **Pausas:** las semanas que toca una pausa no cuentan para el objetivo.

## Decisiones para las próximas fases

- Los pesos se guardan en kilos y se convierten al mostrarlos.
- Los objetivos semanales llevan fecha de inicio (`effectiveFrom`, siempre inicio de semana). Cambiarlos no altera semanas pasadas.
- La sesión copia los ejercicios realizados; editar una rutina no cambia el historial.
- Las estadísticas y el crecimiento se calculan desde las sesiones, no se guardan como contadores.
- Crecimiento: cada semana aporta `min(1, sesiones / objetivo)`; la planta se completa al sumar las semanas que pide. Una semana sin entrenar no resta.
- Una planta completada se guarda como tal en el inventario y ya no se recalcula.
- Las sesiones solo se empiezan desde Inicio (`TodayCard` y `StartOther`). Entrenar sirve para preparar rutinas, planificar y apuntar días pasados.
- Three.js se carga con `import()` solo al entrar en Cultivo o Jardín.

## Navegación

La ventana de una rutina trabaja sobre un borrador (`routines/useRoutineEditor.ts`): nada se guarda hasta «Guardar cambios» o hasta «Guardar» en el panel de un ejercicio, que guarda la rutina entera sin salir. Al salir con cambios pendientes se pregunta.

Las rutas usan `#` porque GitHub Pages no redirige rutas internas. Hay dos niveles: pestañas (Inicio, Entrenar, Cultivo, Progreso y Perfil, con fundido lateral) y pantallas que se abren encima (rutina, ejercicio, sesión, Jardín…; entran desde la derecha). Si el sistema ya ha animado el gesto de volver, la app no lo repite (`hasUAVisualTransition`).

## Sistema de diseño

Los valores viven en `design/styles/tokens.css` (medidas y tipografía), `design/styles/palettes.css` (colores) y `design/motion.ts`; las pantallas no definen colores, sombras ni curvas propias.

- Una sola luz cenital: canto superior claro, base más oscura, sombra hacia abajo.
- «Raised» sobresale, «inset» está excavado, «glass» flota.
- En claro, todos los fondos son blancos; el color queda para las piezas, que se distinguen por un borde fino y su sombra. La excepción es la ventana de una rutina, que toma su color. En oscuro, el fondo lleva una luz suave de la paleta.
- Cultivo y Jardín usan `tone="white"` en `Screen`: fondo casi blanco para que mande la planta, siempre centrada y sin maceta.
- Los gráficos usan un solo tono (violeta) y siempre muestran su valor en texto. La franja azul es la zona orientativa.
- El color de una rutina es el elegido (`tint`) o, sin elegir, el de la zona que más trabaja (`routines/domain/zones.ts`). Los tonos están en `tokens.css` y `ui/routineColor.ts` hace de cada uno un pastel con su tinta oscura. En automático, dos rutinas del mismo color cambian de tono. Siempre hay un nombre cerca.
- Hay tres paletas (`salvia`, `lavanda` y `melocoton`), cada una en claro y en oscuro. La elegida va en `<html>` como `data-palette`, junto a `data-theme`. La cabecera de `palettes.css` dice qué archivos tocar para cambiar una.
- `<Tinted tint>` pone una pantalla y sus paneles en el color de una rutina (`design/Tinted.module.css`). Un color nuevo de la paleta que se vea en la ventana de una rutina debe redefinirse también ahí.
- Los rellenos de la paleta son pastel y llevan texto oscuro (`--on-accent`), nunca blanco.
- `index.html` aplica tema y paleta antes de pintar leyendo `growfit-theme` y `growfit-palette` de localStorage; la preferencia real está en la base de datos.
- En CSS, `-webkit-backdrop-filter` va **antes** de `backdrop-filter`; al revés, el minificador elimina la versión estándar.
- Con movimiento reducido en el iPhone no hay desplazamientos.

## Informe en PDF

`features/report` dibuja el PDF con jsPDF y usa las mismas funciones de cálculo que Progreso. Se descarga aparte y queda disponible sin conexión. Crear y guardar son dos toques porque iOS solo permite compartir justo después de uno.

## iPhone

- **Barra de estado:** `apple-mobile-web-app-status-bar-style` es `default`. El modo translúcido deja una franja borrosa desde iOS 26.1 ([WebKit 301994](https://bugs.webkit.org/show_bug.cgi?id=301994)). `design/statusBar.ts` pone el mismo color en `theme-color` y en una franja fija arriba (`.status` en `App.module.css`), porque según la versión iOS mira uno u otra. En oscuro es negro.
- iOS decide si el reloj y los iconos van en blanco o en negro según ese color: una web no puede fijarlo. La etiqueta parece leerse al instalar ([WebKit 316008](https://bugs.webkit.org/show_bug.cgi?id=316008)), y las imágenes de arranque siguen siendo claras.
- El documento no se desplaza; cada pantalla tiene su propio desplazamiento.
- Sin imágenes de arranque (`apple-touch-startup-image`) ni logo de carga: al abrir solo se ve el color de fondo. iOS guarda esas imágenes al añadir la app a la pantalla de inicio, así que una instalación anterior a la 0.21.1 conserva la suya hasta volver a añadirla.
- **Historial:** en la app instalada en el iPhone lo lleva el enrutador en memoria (`app/router.ts`), no el navegador. Así iOS no lanza su gesto de volver, que arrastraba la página entera y a veces dejaba la pantalla en negro. Si la app arrastra entradas de una versión anterior a la 0.21.1, volver a ellas no mueve nada y los bordes se protegen hasta que se cierra del todo. A cambio, `Screen` pone el suyo en el borde izquierdo de las pantallas con «Volver».
- **Rutina nueva:** `/entrenamientos/rutina/nueva` trabaja con una rutina que solo está en memoria (vacía o la de una preparada, en el estado de la navegación). No se guarda hasta «Guardar rutina»; al volver atrás se avisa de que se descartará.
- **Deslizar entre pestañas:** `app/TabPager.tsx`. Las cinco están montadas una al lado de otra en un desplazamiento horizontal nativo con `scroll-snap`, así que la página va pegada al dedo; la burbuja de la barra sigue la misma posición (`tabProgress`). Solo la elegida es interactiva (`inert` en las demás). La pestaña a la vista (`shownTab`) cambia al cruzar la mitad; la dirección se actualiza al encajar y con `replace`, para que el gesto de volver no recorra pestañas. Ningún antecesor del paginador puede llevar `filter`: iOS lo repintaría entero en cada paso. Dentro de una pestaña, `usePanel()` dice si se ve (`active`) y si ya puede preparar lo que cuesta (`near`): el 3D de Cultivo no se crea antes. Una zona nueva que se arrastre en horizontal necesita `touch-action: pan-y`; si se desplaza en horizontal, `overscroll-behavior-x: contain`.
- **Peso escrito a mano:** `RoutineExercise.weightSetAt` guarda cuándo se escribió. Si es posterior a la última vez que se hizo el ejercicio, la siguiente sesión usa ese peso y no propone otro; después vuelve a mandar lo último que se hizo (`currentWeight` y `planExercise`).
- **Observaciones y drop set:** viven en el ejercicio de la rutina (`note`, `dropSet`) y se copian en `SessionExercise.plan`. El drop set es un aviso: las series rebajadas no se cuentan aparte.
- **Orden de Mis rutinas:** `Routine.order`, escrito al soltar una tarjeta (`routines/ui/useGridDrag.ts`). Hay que mantenerla pulsada para cogerla: así no compite con el desplazamiento ni con el paso entre pestañas. Las nuevas van al final.
- **Cabecera de Inicio:** con una planta en Cultivo, el saludo va en una tarjeta teñida con el tono de su flor (`petalHue`, calculado de la muestra de `plantColors`, así que una flor nueva no necesita nada más). Sin planta, es la cabecera normal. La frase (`home/domain/message.ts`) cambia cada día.
- **Nombres de ejercicio:** los otros nombres por los que se busca van en `aliases`; el buscador ignora tildes y plurales.
- **Especies bloqueadas:** se ordenan de más fácil a más difícil con `byEffort` (`growth/domain/species.ts`), en Cultivo y en la colección. Una especie nueva necesita su sitio en `BY_EFFORT`.
- **Retos y flores:** ninguna flor se consigue contando sesiones. Un reto publicado no cambia de flor: se pasa a `retired` (`challenges/domain/challenges.ts`) y el nuevo lleva otro `id`, así nadie pierde lo que ya tenía.
- **Especies retiradas:** una especie publicada no se borra. Pasa a `RETIRED` (`growth/domain/species.ts`): deja de ofrecerse, y quien la tuviera la conserva. Así se cambió la gazania por la hortensia.
