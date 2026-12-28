# Fase 4: cultivo

## Qué funciona

- **Elegir planta:** trece especies. Tres están disponibles desde el principio, tres se desbloquean completando plantas y siete tienen su propio reto (0.20.0). Las bloqueadas se ven como siluetas y dicen qué piden.
- **Color (0.18.0):** cuatro por especie (`growth/domain/colors.ts`). Tiñe la yema, el tallo y las hojas desde el brote, y los pétalos al florecer.
- **Crecer:** empieza como tierra vacía y pasa por brote, pequeña, en desarrollo, adulta y florecida. Al abrir Cultivo se ve crecer desde la última vez que se miró.
- **Completar:** la planta espera en Cultivo hasta que se lleva al jardín. Entonces se puede plantar otra.
- **Jardín:** colección con las plantas completadas. Al tocar una se ve en 3D. Colocarlas y decorar: [fase 5](fase-5.md).
- **Al terminar de entrenar:** el resumen avisa si la planta ha crecido.

## Reglas

- Cada sesión suma `1 / objetivo` de su semana hasta cumplirlo. Entrenar más no la acelera y descansar no la hace retroceder.
- Las semanas que pide cada especie están en `growth/domain/species.ts`. Se copian al plantar: cambiarlas no afecta a plantas empezadas.
- El crecimiento se calcula desde las sesiones. Borrar una sesión lo reduce, salvo que la planta ya esté completada.
- La especie y el color se confirman al plantar y no se cambian después. Una planta sin color guardado es la original.
- Sin objetivo semanal no crece; la pantalla pide elegirlo.

## Código

- `growth/domain`: reglas, sin interfaz. `growth/data.ts`: lectura y cambios (tabla `plants`, versión 6 de la base).
- `growth/plant3d`: modelos hechos por código con Three.js. Solo depende de `three` y se carga con `import()`.
- `growth/ui/PlantView.tsx`: une la escena con React. Suelta el lienzo al salir, porque Safari limita cuántos puede haber.
- `growth/images`: los mismos modelos como imagen, para tarjetas y siluetas. Al cambiar un modelo o un color: `npm run images:models`.

## Comprobaciones

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Crecimiento, desbloqueos, completar y llevar al jardín | Pruebas automáticas | Correcto |
| Plantar, terminar una sesión, florecer, llevar al jardín y plantar otra | Chrome con tamaño de iPhone, claro y oscuro | Correcto |
| Entrar y salir de Cultivo doce veces seguidas | Chrome | Correcto |
| Ancho de 320 px, sin desbordes | Chrome | Correcto |

Falta medir la fluidez en un iPhone real.
