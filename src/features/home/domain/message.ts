interface Moment {
  /** Hoy toca entrenar y aún no se ha hecho. */
  trainsToday: boolean
  trainedToday: boolean
  /** La semana está en pausa. */
  paused: boolean
}

interface Growing {
  /** Ya ha florecido. */
  finished: boolean
  /** Objetivo semanal cumplido: la planta ya no crece hasta la próxima. */
  weekDone: boolean
  /** Sin objetivo semanal, la planta no crece. */
  hasGoal: boolean
}

const AHEAD = [
  'Hoy es un buen día para moverte',
  'Cada sesión cuenta, también las cortas',
  'No hace falta que salga perfecto, solo empezar',
  'Poco a poco también es avanzar',
  'Lo que haces hoy se nota en unas semanas',
  'Confía en tu ritmo',
  'Tu constancia ya está dando fruto',
]
const DONE = ['Buen trabajo el de hoy', 'Hoy ya has cumplido contigo', 'Sesión hecha, ahora toca recuperar', 'Un paso más, y se nota']
const REST = [
  'Descansar también es entrenar',
  'Hoy tu cuerpo aprovecha lo que has trabajado',
  'Un día tranquilo también suma',
  'Recuperar bien te hace más fuerte',
  'Lo estás haciendo bien',
]

/** Cambia cada día y no durante el día: abrir la app varias veces no baraja los mensajes. */
const ofDay = (texts: string[], now: Date) => {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000)
  return texts[day % texts.length]!
}

/** Frase de ánimo de Inicio. Nunca reprocha nada. */
export const cheer = (now: Date, { paused, trainedToday, trainsToday }: Moment) =>
  ofDay(trainedToday ? DONE : trainsToday && !paused ? AHEAD : REST, now)

/** Cómo va la planta, en dos o tres palabras: va debajo de su dibujo. */
export function plantState({ finished, weekDone, hasGoal }: Growing, { paused, trainedToday, trainsToday }: Moment): string {
  if (finished) return 'Ha florecido'
  if (!hasGoal) return 'Te espera'
  if (paused) return 'En pausa'
  if (weekDone) return 'Semana completa'
  if (trainedToday) return 'Ha crecido hoy'
  return trainsToday ? 'Hoy crece' : 'Creciendo'
}
