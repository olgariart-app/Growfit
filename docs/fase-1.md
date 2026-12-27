# Fase 1: base del proyecto

## Qué funciona

- Navegación entre Inicio, Entrenamientos, Progreso y Jardín, más Cultivo, Ajustes y Muestrario.
- Preferencias guardadas en el dispositivo: unidad de peso, inicio de semana y animaciones.
- Copias de seguridad: crear, validar y restaurar con confirmación.
- Instalación como app, uso sin conexión y aviso de versión nueva.
- Sistema de diseño con sus componentes y transiciones.

## Qué no incluye

Perfil, rutinas, ejercicios, sesiones, gráficos, cultivo y jardín 3D. Sus pantallas lo indican con «Llega en la fase N». La parcela y el semillero son ilustraciones, no modelos 3D. La unidad de peso se guarda, pero no se usa hasta la fase 2.

## Comprobaciones

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Copias, preferencias y fechas | 11 pruebas automáticas | Correcto |
| Los datos siguen tras recargar | Chrome con tamaño de iPhone | Correcto |
| Crear una copia, cambiar datos y restaurarla | Chrome con tamaño de iPhone | Correcto |
| Archivo que no es una copia | Avisa y no cambia nada | Correcto |
| Abrir con el servidor apagado | Chrome con tamaño de iPhone | Correcto |
| Pasar de 0.1.0 a 0.1.1 conservando datos | Chrome con tamaño de iPhone | Correcto |
| Panel inferior: arrastrar y Escape | Chrome con tamaño de iPhone | Correcto |
| Anchos de 320 a 1024 px, sin desbordes | Chrome | Correcto |

## Pendiente de probar en un iPhone real

- Instalación desde Safari, imagen de arranque y zonas seguras.
- Guardar la copia con la hoja de compartir.
- Fluidez del desenfoque y gesto de volver desde el borde.
