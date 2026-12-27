import type { Session } from '@/core/db/schema'
import { plural, splitDuration } from '@/core/lib/labels'
import { Surface } from '@/design'
import { routineStyle } from '@/features/routines/ui/routineColor'
import { sessionMinutes } from '@/features/session/domain/session'
import { activities, activityTotals, formatMeters } from '../domain/activities'
import { ActivityIcon } from './ActivityIcon'
import css from './Activities.module.css'

/** Aparece solo si en el periodo hay alguna. */
export function ActivityTotals({ sessions }: { sessions: Session[] }) {
  const totals = activityTotals(sessions, sessionMinutes)
  if (totals.length === 0) return null
  return (
    <Surface className={css.totals}>
      <h2>Otras actividades</h2>
      <p className={css.note}>Suman sesiones y tiempo, pero no series ni volumen.</p>
      <ul>
        {totals.map(({ kind, title, sessions: count, minutes, meters }) => (
          <li key={`${kind} ${title}`}>
            <span className={css.badge} style={routineStyle({ tint: activities[kind].tint, shade: 0 })}>
              <ActivityIcon kind={kind} size={24} />
            </span>
            <div>
              <strong>{title}</strong>
              <span>
                {[plural(count, 'sesión', 'sesiones'), splitDuration(minutes).join(' '), meters > 0 && formatMeters(meters, kind)]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  )
}
