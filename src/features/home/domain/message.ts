interface Moment {
  now: Date
  /** Hoy toca entrenar y aún no se ha hecho. */
  trainsToday: boolean
  trainedToday: boolean
  /** La semana está en pausa. */
  paused: boolean
  /** Objetivo semanal cumplido: la planta ya no crece hasta la próxima. */
  weekDone: boolean
  /** Sin objetivo semanal, la planta no crece. */
  hasGoal: boolean
  /** La que está en Cultivo, con el nombre en minúscula. */
  plant: { name: string; finished: boolean } | null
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

function plantText({ plant, paused, hasGoal, weekDone, trainedToday, trainsToday }: Moment): string {
  if (!plant) return 'Elige una planta en Cultivo y crecerá contigo.'
  const yours = `Tu ${plant.name}`
  if (plant.finished) return `${yours} ha florecido gracias a tu constancia.`
  if (!hasGoal) return `${yours} te espera en Cultivo.`
  if (paused) return `${yours} te espera sin prisa.`
  if (weekDone) return `${yours} ya ha crecido todo lo que podía esta semana.`
  if (trainedToday) return `${yours} ha crecido con tu sesión de hoy.`
  if (trainsToday) return `${yours} crecerá con la sesión de hoy.`
  return `${yours} sigue creciendo contigo.`
}

/** El saludo de Inicio: una frase de ánimo y cómo va la planta. Nunca reprocha nada. */
export function homeMessage(moment: Moment): { title: string; text: string } {
  const { now, paused, trainedToday, trainsToday } = moment
  const texts = trainedToday ? DONE : trainsToday && !paused ? AHEAD : REST
  return { title: ofDay(texts, now), text: plantText(moment) }
}
