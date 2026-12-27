# Fase 2: entrenamientos

## Qué funciona

- **Biblioteca:** 79 ejercicios con dibujo, músculos, pasos, errores habituales, dificultad y material. Buscador y filtros por músculo, tipo, material, dificultad y nivel. Nota fija por ejercicio, historial y ejercicios propios.
- **Rutinas:** crear, renombrar, duplicar, borrar y reordenar arrastrando. Series, calentamiento, repeticiones, peso, descanso y duración aproximada. Plan semanal con una rutina por día.
- **Diseñador:** siete preguntas y una propuesta con el motivo de cada ejercicio. Se puede cambiar o quitar cualquiera antes de guardar.
- **Sesión:** lo que se hizo la última vez junto a cada serie, peso sugerido con su motivo, descanso con aviso, cambio de ejercicio sobre la marcha, comentarios y esfuerzo. Se guarda sola y se puede retomar.
- **Resumen:** duración, series, volumen, récords y comparación con la misma rutina. Las sesiones pasadas se pueden editar y borrar.
- **Objetivo semanal y pausas.** Cambiar el objetivo solo afecta a las semanas siguientes.
- **Inicio:** entrenamiento que toca, semana, cumplimiento y últimas sesiones.
- **Progreso y PDF:** series por semana de cada músculo.

## Qué no incluye

- Evolución por ejercicio con gráficas y comparación entre periodos (fase 3).
- La planta: entrenar todavía no hace crecer nada (fase 4).
- Imagen para los ejercicios propios.

## Límites conocidos

- iOS no permite vibrar desde una web ni sonar con la app cerrada o el móvil bloqueado. El descanso avisa en pantalla y con sonido mientras Growfit está abierta.
- En mancuernas se apunta el peso de una, y el volumen se calcula con ese dato.

## Comprobaciones

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Sugerencias, récords, objetivos, pausas, diseñador, catálogo, estadísticas y migración | 41 pruebas automáticas | Correcto |
| Del diseñador a la sesión terminada, pasando por rutina y plan | Chrome con tamaño de iPhone | Correcto |
| Recargar a mitad de sesión: series y descanso siguen | Chrome con tamaño de iPhone | Correcto |
| Editar, borrar y restaurar sesiones con una copia | Chrome con tamaño de iPhone | Correcto |
| Dibujos sin conexión | Chrome con el servidor apagado | Correcto |
| Anchos de 320 y 430 px, sin desbordes | Chrome | Correcto |

## Pendiente de probar en un iPhone real

- Sonido del descanso con música puesta y pantalla siempre encendida durante la sesión.
- Teclado numérico al editar series y arrastre para reordenar.
