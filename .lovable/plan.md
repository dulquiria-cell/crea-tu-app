# Compañero personalizable que crece contigo

## Idea
Cada persona elige su propio "compañero" para la pantalla de inicio. Todos comparten el mismo estilo: trazo simple, colores suaves, carita tierna y fondo redondo, para que se vean parejos entre sí.

Compañeros a elegir (6):
- Plantita (brote → planta con hojas → arbolito con flores)
- Gatito (bebé → gato joven → gato con bufanda)
- Pollito (huevo → pollito → gallinita)
- Hongo (puntito → hongo pequeño → hongo grande con manchas)
- Nube (nubecita → nube con gotas → nube con arcoíris)
- Luna (luna nueva → media luna → luna llena con estrellas)

## Crecimiento orgánico
Cuatro etapas ligadas a los logros que ya existen:
1. Inicio (0–2 días)
2. Semilla plantada (3 días)
3. Brote (7 días)
4. Árbol fuerte (30 días)

Entre etapas habrá pequeños detalles que van apareciendo poco a poco (una hoja más, un brillo, una flor) según los hábitos cumplidos, para que el cambio se sienta gradual y no a saltos.

## Primer paso: ejemplo para tu aprobación
Antes de tocar la app, generaré una hoja de muestra con los 6 compañeros en sus 4 etapas y te la mostraré aquí en el chat. Solo después de que la apruebes (o pidas cambios) los agrego a la app.

## Después de aprobar
- Nueva sección "Mi compañero" en Ajustes para elegirlo y ponerle nombre.
- La pantalla de inicio muestra el compañero en su etapa actual, con un mensaje cuando crece.
- Estadísticas muestra la siguiente etapa y cuánto falta.
- La elección se guarda en tu cuenta y se sincroniza entre dispositivos.

## Detalles técnicos
- Ilustraciones generadas con un mismo prompt de estilo; guardadas como recursos de la app.
- Nuevos campos en el estado: `companion` y `companionName`; etapa calculada a partir de la racha más larga y total de cumplimientos (función pura con prueba).
- Reemplaza la imagen fija de la plantita en inicio y ajustes.
