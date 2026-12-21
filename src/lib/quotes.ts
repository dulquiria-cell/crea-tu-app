/** Stock de frases motivacionales, alentadoras y enfocadas en constancia y propósito. */
export const DAILY_QUOTES: readonly string[] = [
  "Pequeños pasos cada día construyen grandes cambios.",
  "No tienes que hacerlo perfecto hoy; solo tienes que hacerlo con cariño.",
  "Tu versión del futuro te va a agradecer el esfuerzo de hoy.",
  "Cada hábito cumplido es un voto de confianza hacia ti mismo.",
  "La constancia suave vence siempre a la prisa.",
  "Hoy es una nueva oportunidad para cuidar lo que te importa.",
  "Aunque sea en versión mini, seguir avanzando cuenta muchísimo.",
  "Celebra cada pequeño logro: así se construye una gran racha.",
  "No se trata de tener más tiempo, sino de regalarte unos minutos hoy.",
  "Lo que haces con calma y frecuencia se vuelve parte de quien eres.",
  "Respira hondo: un paso a la vez es más que suficiente.",
  "Tu propósito vale la pena, incluso en los días con menos energía.",
  "Hoy puedes elegir avanzar un 1% más cerca de tu meta.",
  "Cada vez que cumples contigo, crece tu confianza.",
  "La alegría también está en disfrutar el proceso, no solo la meta.",
  "Un día a la vez, con paciencia, alegría y corazón.",
  "Si hoy solo puedes dar poquito, ese poquito sigue manteniendo viva la llama.",
  "Los grandes sueños se sostienen con gestos simples repetidos con amor.",
  "Agradece lo que ya lograste esta semana y sigue adelante.",
  "No compitas con nadie más que con tu intención de cuidarte mejor hoy.",
  "Tu ritmo es único y es exactamente el que necesitas para llegar lejos.",
  "Cada mañana trae energía nueva para empezar de cero si hace falta.",
  "Hacer espacio para tus hábitos es hacer espacio para tu bienestar.",
  "Confía en el proceso: las raíces crecen en silencio antes de florecer.",
  "Hoy es un buen día para sentirte orgulloso de tu compromiso.",
  "Cuando recuerdas por qué empezaste, cada esfuerzo cobra sentido.",
  "La disciplina amable se siente como cuidado personal, no como castigo.",
  "Paso corto, mente tranquila y corazón contento.",
  "Lo importante no es nunca fallar, sino volver con una sonrisa.",
  "Cada hábito que eliges hoy está diseñando tu mañana.",
  "Eres capaz de mucho más de lo que imaginas cuando avanzas con constancia.",
  "Que tus metas te inspiren y tus días te abracen en el camino.",
];

/** Devuelve una frase aleatoria distinta a `exclude` cuando sea posible. */
export function pickRandomQuote(exclude?: string): string {
  const pool = exclude ? DAILY_QUOTES.filter((q) => q !== exclude) : DAILY_QUOTES;
  const source = pool.length ? pool : DAILY_QUOTES;
  return source[Math.floor(Math.random() * source.length)] ?? DAILY_QUOTES[0] ?? "Pequeños pasos cada día construyen grandes cambios.";
}
