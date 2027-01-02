import type { ChallengeDone, SpeciesId } from '@/core/db/schema'
import { STARTERS, type ItemId } from '@/features/garden/domain/catalog'
import { factsOf, type ChallengeData, type Fact } from './facts'

export interface Reward {
  items?: ItemId[]
  /** Una parcela más para el jardín. */
  plot?: true
  /** La siguiente especie de Cultivo, sin esperar a completar otra planta. */
  species?: true
  /** Una especie concreta de Cultivo, que solo se consigue así. */
  plant?: SpeciesId
}

export interface Challenge {
  /** Se guarda en los datos: no se renombra. */
  id: string
  name: string
  about: string
  fact: Fact
  target: number
  reward: Reward
}

/** Todos avanzan a cualquier ritmo y ninguno se pierde: descansar solo hace que tarden más. */
export const challenges: Challenge[] = [
  { id: 'first-session', name: 'Primer paso', about: 'Completa tu primera sesión', fact: 'sessions', target: 1, reward: { items: ['stepping-stones'] } },
  { id: 'sessions-10', name: 'Con ritmo', about: 'Completa 10 sesiones', fact: 'sessions', target: 10, reward: { items: ['bush'] } },
  { id: 'twenty-sessions', name: 'Ya es costumbre', about: 'Completa 20 sesiones', fact: 'sessions', target: 20, reward: { items: ['pine'] } },
  { id: 'sessions-50', name: 'Medio centenar', about: 'Completa 50 sesiones', fact: 'sessions', target: 50, reward: { plot: true, items: ['cherry'] } },
  { id: 'week-1', name: 'Semana redonda', about: 'Cumple tu objetivo una semana', fact: 'weeks', target: 1, reward: { plant: 'daffodil', items: ['bluebells'] } },
  { id: 'goal-weeks-4', name: 'Aire tropical', about: 'Cumple tu objetivo 4 semanas, seguidas o no', fact: 'weeks', target: 4, reward: { plant: 'hibiscus' } },
  { id: 'streak-4', name: 'Un mes constante', about: 'Cumple tu objetivo cuatro semanas seguidas. Las pausas no rompen la racha', fact: 'streak', target: 4, reward: { plot: true } },
  { id: 'goal-streak-8', name: 'Dos meses constantes', about: 'Cumple tu objetivo 8 semanas seguidas. Las pausas no rompen la racha', fact: 'streak', target: 8, reward: { plant: 'strelitzia' } },
  { id: 'goal-streak-16', name: 'Paciencia de orquídea', about: 'Cumple tu objetivo 16 semanas seguidas. Las pausas no rompen la racha', fact: 'streak', target: 16, reward: { plant: 'orchid' } },
  { id: 'weeks-12', name: 'A tu ritmo', about: 'Cumple tu objetivo 12 semanas, seguidas o no', fact: 'weeks', target: 12, reward: { plot: true, items: ['bench'] } },
  { id: 'full-routine', name: 'De principio a fin', about: 'Completa todas las series de una rutina', fact: 'fullRoutines', target: 1, reward: { items: ['clay-pot'] } },
  { id: 'full-routines-5', name: 'Mirando al sol', about: 'Completa todas las series de 5 rutinas', fact: 'fullRoutines', target: 5, reward: { plant: 'sunflower' } },
  { id: 'full-routine-10', name: 'Sin dejar nada', about: 'Completa todas las series de 10 rutinas', fact: 'fullRoutines', target: 10, reward: { species: true, items: ['planter'] } },
  { id: 'record-1', name: 'Marca personal', about: 'Mejora la marca de un ejercicio', fact: 'records', target: 1, reward: { items: ['lantern'] } },
  { id: 'record-5', name: 'Superándote', about: 'Mejora tus marcas 5 veces', fact: 'records', target: 5, reward: { plant: 'rose' } },
  { id: 'record-15', name: 'Cada vez más fuerte', about: 'Mejora tus marcas 15 veces', fact: 'records', target: 15, reward: { items: ['birdbath'] } },
  { id: 'record-40', name: 'Fuerza de protea', about: 'Mejora tus marcas 40 veces', fact: 'records', target: 40, reward: { plant: 'protea' } },
  { id: 'muscles', name: 'Cuerpo completo', about: 'Trabaja 8 músculos distintos', fact: 'muscles', target: 8, reward: { items: ['flower-bush'] } },
  { id: 'exercises-10', name: 'Probar cosas nuevas', about: 'Prueba 10 ejercicios distintos', fact: 'exercises', target: 10, reward: { plant: 'poppy' } },
  { id: 'exercises-20', name: 'Curiosidad', about: 'Prueba 20 ejercicios distintos', fact: 'exercises', target: 20, reward: { items: ['mushrooms'] } },
  { id: 'activity', name: 'Cambio de aires', about: 'Registra otra actividad: nadar, caminar, bailar…', fact: 'activities', target: 1, reward: { items: ['rocks'] } },
  { id: 'other-activities-5', name: 'Otros aires', about: 'Registra otras actividades 5 veces', fact: 'activities', target: 5, reward: { plant: 'calla' } },
  { id: 'activities-10', name: 'Más allá del gimnasio', about: 'Registra otras actividades 10 veces', fact: 'activities', target: 10, reward: { items: ['pond'] } },
  { id: 'plant-1', name: 'Primera flor', about: 'Completa una planta', fact: 'plants', target: 1, reward: { items: ['fence', 'olive'] } },
  { id: 'plants-3', name: 'Buena mano', about: 'Completa tres plantas', fact: 'plants', target: 3, reward: { items: ['arch'] } },
]

/**
 * Retos que ya no se ofrecen porque su premio cambió. Quien los consiguió conserva lo que le dieron. Para cambiar la
 * flor de un reto publicado: se mueve aquí tal cual y el nuevo lleva otro `id`.
 */
const retired: Challenge[] = [
  { id: 'sessions-5', name: 'Cogiendo impulso', about: 'Completa 5 sesiones', fact: 'sessions', target: 5, reward: { plant: 'daffodil' } },
  { id: 'sessions-20', name: 'Ya es costumbre', about: 'Completa 20 sesiones', fact: 'sessions', target: 20, reward: { species: true, items: ['pine'] } },
  { id: 'sessions-30', name: 'Buen calor', about: 'Completa 30 sesiones', fact: 'sessions', target: 30, reward: { plant: 'hibiscus' } },
  { id: 'sessions-100', name: 'Cien veces tú', about: 'Completa 100 sesiones', fact: 'sessions', target: 100, reward: { plant: 'orchid' } },
  { id: 'weeks-4', name: 'Mirando al sol', about: 'Cumple tu objetivo 4 semanas, seguidas o no', fact: 'weeks', target: 4, reward: { plant: 'sunflower' } },
  { id: 'streak-8', name: 'Dos meses constantes', about: 'Cumple tu objetivo ocho semanas seguidas. Las pausas no rompen la racha', fact: 'streak', target: 8, reward: { plant: 'protea' } },
  { id: 'full-routine-5', name: 'Todo redondo', about: 'Completa todas las series de 5 rutinas', fact: 'fullRoutines', target: 5, reward: { plant: 'calla' } },
  { id: 'activities-5', name: 'Otros aires', about: 'Registra otras actividades 5 veces', fact: 'activities', target: 5, reward: { plant: 'strelitzia' } },
]

/** El que ocupa su lugar pide lo mismo con otro premio. */
const successor = (old: Challenge) => challenges.find(({ fact, target }) => fact === old.fact && target === old.target)

/** El reto que da una especie, si no se consigue completando plantas. */
export const challengeFor = (id: SpeciesId) => challenges.find(({ reward }) => reward.plant === id)

export interface ChallengeState {
  challenge: Challenge
  progress: number
  done: ChallengeDone | null
}

/** Los guardados mandan: aunque después se borren sesiones, lo conseguido se queda. */
export function challengeStates(data: ChallengeData, saved: ChallengeDone[], now: Date): ChallengeState[] {
  const facts = factsOf(data, now)
  const found = new Map<Fact, string[]>()
  const daysOf = (fact: Fact) => {
    const days = found.get(fact) ?? facts[fact]()
    found.set(fact, days)
    return days
  }
  const past = retired.flatMap((challenge) => {
    const done = saved.find(({ id }) => id === challenge.id)
    return done ? [{ challenge, progress: challenge.target, done }] : []
  })
  const current = challenges.map((challenge): ChallengeState => {
    const before = past.find((state) => successor(state.challenge) === challenge)?.done
    const done = saved.find(({ id }) => id === challenge.id) ?? (before && { id: challenge.id, completedOn: before.completedOn })
    if (done) return { challenge, progress: challenge.target, done }
    const days = daysOf(challenge.fact)
    const completedOn = days[challenge.target - 1]
    return {
      challenge,
      progress: Math.min(days.length, challenge.target),
      done: completedOn ? { id: challenge.id, completedOn } : null,
    }
  })
  return [...current, ...past.filter(({ challenge }) => !successor(challenge))]
}

export interface Unlocked {
  items: ItemId[]
  plots: number
  /** Especies de más en Cultivo, por el orden de siempre. */
  species: number
  /** Especies que da un reto concreto. */
  given: SpeciesId[]
}

export function unlockedBy(done: Pick<ChallengeDone, 'id'>[]): Unlocked {
  const rewards = [...challenges, ...retired].filter(({ id }) => done.some((saved) => saved.id === id)).map(({ reward }) => reward)
  return {
    items: [...new Set([...STARTERS, ...rewards.flatMap(({ items = [] }) => items)])],
    plots: 1 + rewards.filter(({ plot }) => plot).length,
    // Una sola, también si se consiguió con el reto antiguo y con el de ahora.
    species: rewards.some(({ species }) => species) ? 1 : 0,
    given: [...new Set(rewards.flatMap(({ plant }) => plant ?? []))],
  }
}
