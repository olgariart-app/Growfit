# Growfit

Aplicación personal de entrenamiento con un jardín que crece con tu constancia. Es una web instalable (PWA): funciona sin conexión y guarda todos los datos en el dispositivo.

**Abrir la app:** https://olgariart-app.github.io/Growfit/

## Estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| 1. Base | Proyecto, navegación, sistema de diseño, PWA, preferencias y copias | Hecha |
| 2. Entrenamientos | Perfil, biblioteca, rutinas, diseñador y registro de sesiones | Hecha |
| 3. Estadísticas | Comparación entre periodos, constancia, récords, series por músculo y evolución de cada ejercicio | Terminada |
| 4. Cultivo | Seis plantas en 3D que crecen con tu objetivo semanal | Terminada |
| 5. Jardín | Escenario 3D, colección y recompensas | Pendiente |
| 6. Acabado | Rendimiento, pruebas en iPhone y revisión final | Pendiente |

Lo que aún no existe aparece en la app marcado con «Llega en la fase N».

## Instalar en el iPhone

1. Abre la dirección de arriba en **Safari**.
2. Toca **Compartir** (puede estar dentro del botón de los tres puntos).
3. Elige **Añadir a pantalla de inicio** y toca **Añadir**.

Hazlo antes de registrar datos: el iPhone guarda por separado lo que haces en Safari y lo que haces en la app instalada. Si ya tienes datos en Safari, crea una copia allí y restáurala en la app (Perfil → Copia de seguridad).

## Desarrollo

Requiere Node 22 o posterior.

```bash
npm install
npm run dev        # servidor local
npm test           # pruebas automáticas
npm run lint       # revisión del código
npm run build      # comprueba tipos y compila en dist/
npm run preview    # sirve la compilación, con modo sin conexión
npm run assets     # regenera iconos y pantallas de carga desde assets-src/
```

El modo sin conexión solo funciona con `build` + `preview`, no con `dev`.

## Publicación

Cada cambio en `main` se comprueba, se compila y se publica en GitHub Pages (`.github/workflows/deploy.yml`). Solo hay que activarlo una vez: **Settings → Pages → Source → GitHub Actions**.

La ruta base se toma del nombre del repositorio. Al publicar una versión nueva conviene subir `version` en `package.json`: es el número que se ve en Perfil.

## Documentación

- [Arquitectura y reglas del código](docs/arquitectura.md)
- [Fase 1: qué incluye y cómo se comprobó](docs/fase-1.md)
- [Fase 2: qué incluye y cómo se comprobó](docs/fase-2.md)
- [Fase 3: qué incluye y cómo se comprobó](docs/fase-3.md)
- [Fase 4: qué incluye y cómo se comprobó](docs/fase-4.md)

## Ilustraciones

Los dibujos de `public/exercises` son una adaptación de [Workout Guide](https://github.com/bryllim/workout-guide), de Bryl Lim, basada en [Everkinetic](https://github.com/everkinetic/data), con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Autoría y cambios en [`public/exercises/LICENSE.md`](public/exercises/LICENSE.md).

Las siluetas del mapa muscular son una adaptación de [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter), con [licencia MIT](public/exercises/LICENSE-body-highlighter.txt).
