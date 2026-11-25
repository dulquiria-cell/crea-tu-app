# Compañero personalizable que crece contigo

## Idea
Cada persona elige su propio "compañero" para la pantalla de inicio. Todos comparten el mismo estilo: trazo simple, colores suaves, carita tierna y fondo redondo, para que se vean parejos entre sí.

Compañeros a elegir (6):
- Plantita (brote → planta con hojas → arbolito con flores)
- Gatito (bebé → gato joven → gato con bufanda)
- Pollito (huevo → pollito → gallinita)
- Mariposa (huevito en hoja → oruga → capullo → mariposa de colores)
- Guacamayo azul, inspirado en un guacamayo real (sin copiar al personaje de la película): huevo → polluelo → joven → guacamayo con alas abiertas
- Tortuguita (propuesta para el sexto lugar; puedes cambiarla): huevo en la arena → bebé → tortuga → tortuga con flor en el caparazón

## Crecimiento orgánico
Cuatro etapas ligadas a los logros que ya existen:
1. Inicio (0–2 días)
2. Semilla plantada (3 días)
3. Brote (7 días)
4. Árbol fuerte (30 días)

Entre etapas aparecen pequeños detalles poco a poco según los hábitos cumplidos, para que el cambio se sienta gradual.

## Primer paso: nuevo ejemplo para tu aprobación
Generaré una nueva hoja de muestra con los 3 compañeros nuevos en sus 4 etapas, en el mismo estilo que los que te gustaron, y te la mostraré antes de tocar la app.

## Después de aprobar
- Sección "Mi compañero" en Ajustes para elegirlo y ponerle nombre.
- La pantalla de inicio muestra el compañero en su etapa actual, con un mensaje cuando crece.
- Estadísticas muestra la siguiente etapa y cuánto falta.
- La elección se guarda en tu cuenta y se sincroniza entre dispositivos.

## Detalles técnicos
- Ilustraciones generadas con un mismo prompt de estilo; guardadas como recursos de la app.
- Nuevos campos en el estado: `companion` y `companionName`; etapa calculada a partir de la racha y cumplimientos (función pura con prueba).
- Reemplaza la imagen fija de la plantita en inicio y ajustes.
