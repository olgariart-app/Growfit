# Fase 1: base del proyecto

## Qué funciona

- Navegación entre Inicio, Entrenar, Cultivo, Progreso y Perfil. El Jardín se abre desde Cultivo.
- Progreso (adelantado de la fase 3): calendario, cifras por mes y año, y series por grupo muscular. Lee la tabla `sessions`, vacía hasta la fase 2.
- Perfil: foto (se puede reencuadrar), nombre y usuario, y tres tarjetas: personal, personalización, y datos y soporte. El modo y el color están en Personalización, Apariencia. «Copia de seguridad y datos» abre su propia pantalla: crear, restaurar y borrar todo (0.13.0). Las animaciones siguen el ajuste de Accesibilidad del iPhone.
- PDF con el progreso de un mes o de un año.
- Copias de seguridad: crear, validar y restaurar con confirmación.
- Instalación como app, uso sin conexión y aviso de versión nueva.
- Sistema de diseño con sus componentes y transiciones.

## Qué no incluye

Perfil, rutinas, ejercicios, registro de sesiones, evolución por ejercicio, cultivo y jardín 3D. Sus pantallas lo indican con «Llega en la fase N». La parcela y el semillero son ilustraciones, no modelos 3D. La unidad de peso ya se aplica al volumen.

## Comprobaciones

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Copias, preferencias, fechas, estadísticas y migración | 20 pruebas automáticas | Correcto |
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
