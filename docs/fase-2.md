# Fase 2: entrenamientos

## Qué funciona

- **Biblioteca:** 79 ejercicios con dibujo, músculos, pasos, errores habituales, dificultad y material. Buscador y filtros por músculo, tipo, material, dificultad y nivel. Nota fija por ejercicio, historial y ejercicios propios.
- **Rutinas:** crear, renombrar, duplicar, borrar y reordenar arrastrando. Series, calentamiento, repeticiones, peso, descanso y duración aproximada. El botón de eliminar está en cada tarjeta; las sesiones ya hechas se conservan.
- **Apuntar días pasados (0.12.0):** al tocar un día en el calendario de Entrenar, «Apuntar» guarda una rutina, un entreno sin rutina u otra actividad con la fecha de ese día. Sale escrito lo último que se hizo antes de esa fecha y no se guarda nada hasta confirmarlo. El historial, los récords y la semana van por la fecha de la sesión. Al editar una sesión se puede cambiar el día y añadir ejercicios.
- **Rutinas preparadas (0.5.0):** cuerpo completo y por grupo (hombro y pecho, espalda, brazos, piernas, glúteos, abdominales y cardio), adaptadas al perfil. Sugerencias de qué grupos juntar, con el motivo, y repartos de 3, 4 y 5 días. Se pueden fijar 8 o 12 repeticiones antes de añadirlas (0.7.0).
- **Otras actividades (0.9.0):** 16 tipos, de natación a voleibol. Se guardan en Mis rutinas, se planifican igual y se apuntan al terminar con duración, distancia, desnivel y notas según el tipo. También se pueden apuntar una sola vez.
- **Color de cada rutina (0.9.0):** automático según el músculo o elegido entre diez, desde la paleta de Mis rutinas o dentro de cada una.
- **Mapa muscular (0.5.0):** cuerpo por delante y por detrás. Tocar un músculo enseña sus ejercicios.
- **Calendario (0.5.0):** mes completo con la rutina de cada día. El cuadrado entero lleva su color y un tick marca lo hecho. Se cambia solo una fecha o todas las semanas.
- **Diseñador:** siete preguntas y una propuesta con el motivo de cada ejercicio. Se puede cambiar o quitar cualquiera antes de guardar.
- **Sesión:** un ejercicio en pantalla, fichas de series y dos tarjetas grandes para peso y repeticiones. Lo que se hizo la última vez junto a cada serie, recomendación de peso que se acepta o se deja pasar, descanso con aviso, cambio de ejercicio sobre la marcha, comentarios y esfuerzo. Se guarda sola y se puede retomar.
- **Resumen:** duración, series, volumen, récords y comparación con la misma rutina. Las sesiones pasadas se pueden editar y borrar.
- **Objetivo semanal y pausas.** Cambiar el objetivo solo afecta a las semanas siguientes.
- **Inicio:** la semana con una tarjeta por sesión del objetivo, la rutina que toca (tocarla abre su edición) y, en otra tarjeta, entrenar otra cosa. Desde la 0.18.0 pregunta si se ha hecho la actividad planificada y no lleva calendario.
- **Nombre de la rutina (0.18.0):** se cambia tocándolo y se guarda al aceptarlo. El fondo solo cambia si se elige un color.
- **Progreso y PDF:** series por semana de cada músculo.

## Qué no incluye

- La planta: entrenar todavía no hace crecer nada (fase 4).
- Imagen para los ejercicios propios.

## Límites conocidos

- iOS no permite vibrar desde una web ni sonar con la app cerrada o el móvil bloqueado. El descanso avisa en pantalla y con sonido mientras Growfit está abierta.
- En mancuernas se apunta el peso de una, y el volumen se calcula con ese dato.

## Comprobaciones

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Sugerencias, récords, objetivos, pausas, diseñador, catálogo, plantillas, calendario, estadísticas y migración | 54 pruebas automáticas | Correcto |
| Del diseñador a la sesión terminada, pasando por rutina y plan | Chrome con tamaño de iPhone | Correcto |
| Recargar a mitad de sesión: series y descanso siguen | Chrome con tamaño de iPhone | Correcto |
| Editar, borrar y restaurar sesiones con una copia | Chrome con tamaño de iPhone | Correcto |
| Dibujos sin conexión | Chrome con el servidor apagado | Correcto |
| Añadir, combinar, repartir y eliminar rutinas; cambiar una fecha; mapa con y sin conexión | Chrome con tamaño de iPhone | Correcto |
| Anchos de 320 y 430 px, sin desbordes | Chrome | Correcto |

## Pendiente de probar en un iPhone real

- Sonido del descanso con música puesta y pantalla siempre encendida durante la sesión.
- Teclado numérico al editar series y arrastre para reordenar.
