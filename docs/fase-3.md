# Fase 3: estadísticas

## Qué funciona

Todo está a la vista en Progreso, por mes o por año. Desde la 0.18.0, arriba hay un mensaje con una mejora real y el mes incluye su calendario de sesiones.

- **Frente al periodo anterior:** sesiones, series, repeticiones, volumen y tiempo, cada uno por separado.
- **Constancia:** semanas con el objetivo cumplido, con el detalle de cada una al ver el mes.
- **Récords:** la mejor marca nueva de cada ejercicio en el periodo. Tocarla abre la sesión.
- **Series por músculo:** media por semana, con la zona orientativa a partir de nivel intermedio.
- **Tus ejercicios:** qué ha cambiado en cada uno. Tocarlo abre sus gráficas de peso y repeticiones (o tiempo y distancia) y la mejor marca. Desde la 0.16.0 no incluye volumen ni la lista de sesiones, que siguen en el calendario. Las gráficas están también en la ficha del ejercicio.

- **Otras actividades (0.9.0):** sesiones, tiempo y distancia de natación, senderismo o deportes. Suman sesiones y tiempo, nunca series ni volumen.
- **Peso corporal (0.9.0):** un registro por día, con gráfica del periodo y pantalla propia para verlo. Desde la 0.18.0 se apunta, corrige y borra solo en Perfil, «Datos corporales». Entra en las copias de seguridad. El cambio se dice sin valorarlo.
- **Altura e índices (0.17.0):** la altura y las medidas se editan en Perfil. Con el último peso da el índice de masa corporal. Con cuello, cintura y cadera se estima la grasa y la masa magra. Nada aparece hasta tener los datos que necesita.

## Cómo se calcula

- Solo cuentan sesiones terminadas y series marcadas que no sean de calentamiento.
- Un periodo a medias se compara con los mismos días del anterior.
- Una semana pertenece al mes en el que cae su día central. Las semanas en pausa no cuentan, y la que está en curso solo suma si ya está cumplida.
- El cambio de un ejercicio va de la última vez antes del periodo a la más reciente. Primero se mira el peso; si es el mismo, las repeticiones de la mejor serie.
- En una máquina asistida, menos ayuda es una mejora. Esa ayuda no suma volumen.
- Índice de masa corporal: peso entre altura al cuadrado. Referencia de 18,5 a 25 para mayores de 20 años ([CDC](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html)).
- Grasa corporal: fórmula de la Marina de EE. UU. (Hodgdon y Beckett, 1984). Su error habitual es de 3 a 4 puntos y suele quedar por debajo de una densitometría ([comparación](https://pmc.ncbi.nlm.nih.gov/articles/PMC10282178)). La masa magra usa el peso que había el día de las medidas.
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
