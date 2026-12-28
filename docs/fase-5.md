# Fase 5: jardín, colección y retos

## Qué funciona

- **Jardín:** un terreno en 3D. Un dedo lo gira, dos lo acercan y lo desplazan, y al tocar una planta se abre su ficha.
- **Decorar:** añadir, mover, girar y guardar plantas y elementos. Todo se guarda al momento. Lo guardado sigue en la colección.
- **Retos:** 24, con progreso, recompensa y fecha. Avanzan solos con lo que ya se registra.
- **Colección:** plantas y elementos conseguidos, y los pendientes como silueta con lo que piden.
- **Al terminar de entrenar:** el resumen avisa de los retos recién conseguidos.

## Reglas

- Una planta en crecimiento nunca aparece en el jardín. Al llevarla desde Cultivo se coloca sola en un hueco libre.
- Cada planta completada se puede poner una vez. Cada elemento, tantas como se quiera, hasta 40 piezas por parcela.
- Se empieza con una parcela, margaritas, roca y camino de grava. Los retos añaden hasta tres parcelas y 17 elementos. Siete retos dan cada uno una especie de Cultivo.
- Un reto conseguido se guarda con su fecha y no se pierde, aunque después se borren sesiones. Los datos de ejemplo no dan retos propios: los suyos se van con ellos.
- Dos piezas no pueden pisarse, salvo los caminos, que van a ras de suelo. Si al soltar no cabe, vuelve a su sitio.

## Código

- `challenges/domain`: hechos que se cuentan (`facts.ts`) y retos (`challenges.ts`). Los `id` se guardan: no se renombran.
- `garden/domain`: catálogo de elementos y reglas de colocación. No importa Three.js, así que retos y colección no cargan el 3D.
- `garden/data.ts`: lectura y cambios (tablas `gardenPieces` y `challenges`, versión 8 de la base).
- `garden/garden3d`: modelos hechos por código y escena. Las piezas iguales se dibujan de una vez y la sombra solo se recalcula cuando algo se mueve.
- `garden/images`: los mismos modelos como imagen. Al cambiar uno: `npm run images:models garden/`.

Para añadir una especie: su `id` en `schema.ts`, sus datos y colores en `growth/domain`, su modelo en `growth/plant3d/species.ts`, sus imágenes y un reto con `reward.plant`.

Para añadir un elemento: su `id` en `catalog.ts`, su modelo en `decor.ts`, su imagen y un reto que lo dé.

## Comprobaciones

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Retos, recompensas, colocación, guardado y paso desde la versión 7 | Pruebas automáticas | Correcto |
| Añadir, arrastrar, girar, guardar, recolocar y recargar | Chrome con tamaño de iPhone | Correcto |
| Girar y arrastrar no cambian de pestaña | Chrome con gestos táctiles | Correcto |
| Copia de seguridad: crear, borrar y restaurar | Chrome | Correcto |
| Sin conexión y con movimiento reducido | Chrome | Correcto |
| De 320 a 1280 px, sin desbordes | Chrome | Correcto |
| El 3D no se carga en Inicio | Chrome | Correcto |

Falta medir la fluidez en un iPhone real. El jardín de ejemplo dibuja unos 190.000 triángulos.
