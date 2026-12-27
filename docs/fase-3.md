# Fase 3: estadísticas

## Qué funciona

Todo está a la vista en Progreso, por mes o por año. El calendario de sesiones vive ahora en Inicio.

- **Frente al periodo anterior:** sesiones, series, repeticiones, volumen y tiempo, cada uno por separado.
- **Constancia:** semanas con el objetivo cumplido, con el detalle de cada una al ver el mes.
- **Récords:** la mejor marca nueva de cada ejercicio en el periodo. Tocarla abre la sesión.
- **Series por músculo:** media por semana, con la zona orientativa a partir de nivel intermedio.
- **Tus ejercicios:** qué ha cambiado en cada uno. Tocarlo abre sus gráficas de peso y repeticiones (o tiempo y distancia) y la mejor marca. Desde la 0.16.0 no incluye volumen ni la lista de sesiones, que siguen en el calendario. Las gráficas están también en la ficha del ejercicio.

- **Otras actividades (0.9.0):** sesiones, tiempo y distancia de natación, senderismo o deportes. Suman sesiones y tiempo, nunca series ni volumen.
- **Peso corporal (0.9.0):** un registro por día, con gráfica del periodo y pantalla propia para ver, corregir y borrar. Entra en las copias de seguridad. El cambio se dice sin valorarlo.

## Cómo se calcula

- Solo cuentan sesiones terminadas y series marcadas que no sean de calentamiento.
- Un periodo a medias se compara con los mismos días del anterior.
- Una semana pertenece al mes en el que cae su día central. Las semanas en pausa no cuentan, y la que está en curso solo suma si ya está cumplida.
- El cambio de un ejercicio va de la última vez antes del periodo a la más reciente. Primero se mira el peso; si es el mismo, las repeticiones de la mejor serie.
- En una máquina asistida, menos ayuda es una mejora. Esa ayuda no suma volumen.
- No hay puntuación de fuerza ni calorías: son estimaciones que no se pueden comprobar.

El cálculo está en `src/features/progress/domain` y no depende de la interfaz.

## Comprobaciones

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Comparaciones, constancia, evolución, mejores marcas y récords | Pruebas automáticas | Correcto |
| Un año de datos de prueba: mes, año, cinco formas de medir y vuelta al mismo periodo | Chrome con tamaño de iPhone, claro y oscuro | Correcto |
| Sin sesiones | Chrome con tamaño de iPhone | Correcto |
| Ancho de 320 px, sin desbordes | Chrome | Correcto |

Falta probarlo en un iPhone real.
