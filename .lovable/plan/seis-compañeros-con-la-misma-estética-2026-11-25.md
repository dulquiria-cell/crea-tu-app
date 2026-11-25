# Seis compañeros con la misma estética

## Qué haré
1. Rehacer la plantita, el gatito y el pollito con la estética que te gustó (la de la mariposa, el guacamayo y la tortuga): más detalle, carita tierna, colores suaves y fondo redondo color crema. Te enseño la hoja de muestra antes de seguir.
2. Crear cada etapa por separado (6 compañeros × 4 etapas = 24 dibujos) en ese mismo estilo, con fondo transparente para la app.
3. Agregar "Mi compañero" en Ajustes: elegir entre Plantita, Gatito, Pollito, Mariposa, Guacamayo y Tortuguita, y ponerle nombre.
4. Inicio: el compañero aparece en su etapa actual, con un mensaje cuando crece.
5. Estadísticas: la siguiente etapa y cuánto falta.
6. La elección se guarda en tu cuenta y se sincroniza entre dispositivos.

## Etapas
Inicio (0–2 días) → Semilla plantada (3) → Brote (7) → Árbol fuerte (30), según tu mejor racha.

## Detalles técnicos
- Dibujos guardados como recursos de la app; en el estado se agregan `companion` y `companionName`.
- Función pura `companionStage(habits)` con prueba de los umbrales 3/7/30.
- Reemplaza la imagen fija de la plantita en inicio y ajustes.
