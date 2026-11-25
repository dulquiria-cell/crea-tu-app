export const PALETTES: Record<string, string[]> = {
  Dopamina: ['pink', 'sun', 'mint', 'iris', 'coral', 'sky', 'lime', 'rose'],
  Macarrón: ['blush', 'ice', 'lavender', 'lemon', 'pistachio', 'peach', 'aqua', 'lilac'],
  'Smoothie & Jugo': ['peach', 'apricot', 'aqua', 'salmon', 'periwinkle', 'berry', 'lime', 'lemon'],
  Morandi: ['sage', 'dusty', 'mist', 'clay', 'olive', 'mauve', 'stone', 'steel'],
  'Vintage Nostalgia': ['ochre', 'olive', 'pistachio', 'apricot', 'dusty', 'clay', 'steel', 'rose'],
  Oriental: ['ruby', 'jade', 'sun', 'ink', 'salmon', 'ice', 'berry', 'ochre'],
};
export const colorValue = (color: string) => color.startsWith('#') || color.startsWith('oklch') ? color : `var(--swatch-${color})`;
export const AVATARS = ['🦊','🐼','🐨','🐰','🐸','🐱','🐶','🐙','🦋','🌻','🌱','🍓','🍑','🌈','☁️','⭐','😊','😎','🥰','🤓','😺','🦄','🐢','🦜','🐝','🌸','🌙','🔥','🎀','🍀','🧸','💜'];
export const ICONS = ['💧','🧘','📚','🏃','🥗','😴','✍️','🌿','🎨','🧹','💊','🙏','🎧','☀️','🚶','💪','🍎','🦷','🛁','🧴','🚲','🏊','🧠','⏰','📱','🚭','💰','🪴','🎹','🐾','☕','🌙'];
export const CATEGORIES = {
  Populares: [['Beber agua','💧','Un sorbo de agua'],['Leer 15 minutos','📚','Leer una página'],['Meditar','🧘','Tres respiraciones']],
  Salud: [['Comer una fruta','🍎','Un bocado de fruta'],['Dormir a tiempo','😴','Dejar el teléfono'],['Cuidar mi piel','🧴','Lavar mi cara'],['Lavarse los dientes','🦷','Cepillar 30 segundos']],
  Deportes: [['Caminar 20 minutos','🚶','Caminar 2 minutos'],['Hacer ejercicio','💪','Una flexión'],['Estirar','🌿','Un estiramiento'],['Salir en bicicleta','🚲','Pedalear 5 minutos']],
  'Estilo de vida': [['Ordenar mi espacio','🧹','Tender la cama'],['Escribir gratitudes','🙏','Una gratitud'],['Cuidar mis plantas','🪴','Revisar una planta'],['Dibujar','🎨','Hacer un garabato']],
  Tiempo: [['Estudiar un idioma','🧠','Aprender una palabra'],['Planear mi día','✍️','Elegir una prioridad'],['Tiempo sin pantallas','📱','Un minuto sin teléfono'],['Ahorrar','💰','Guardar una moneda']],
  'Dejar de…': [['Reducir el café','☕','Cambiar una taza por agua'],['Dejar de fumar','🚭','Posponer un cigarrillo'],['Evitar desvelarme','🌙','Acostarme 5 minutos antes']],
} as const;