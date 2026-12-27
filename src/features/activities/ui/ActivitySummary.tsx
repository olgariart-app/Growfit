import type { ActivityLog, Session } from '@/core/db/schema'
import { splitDuration, whole } from '@/core/lib/labels'
import { sessionMinutes } from '@/features/session/domain/session'
import sessionCss from '@/features/session/ui/Session.module.css'
import { formatMeters } from '../domain/activities'
import css from './Activities.module.css'

/** El resumen de una actividad: solo enseña lo que se apuntó. */
export function ActivitySummary({ session, activity }: { session: Session; activity: ActivityLog }) {
  const [time, unit] = splitDuration(sessionMinutes(session))
  const { kind, meters, ascent, note } = activity
  return (
    <>
      <dl className={sessionCss.figures}>
        <div>
          <dt>Duración</dt>
          <dd>
            {time} <small>{unit}</small>
          </dd>
        </div>
        {meters && (
          <div>
            <dt>Distancia</dt>
            <dd>{formatMeters(meters, kind)}</dd>
          </div>
        )}
        {ascent && (
          <div>
            <dt>Desnivel</dt>
            <dd>{whole.format(ascent)} m</dd>
          </div>
        )}
      </dl>
      {note && (
        <section className={sessionCss.section}>
          <h2>Notas</h2>
          <p className={css.noteText}>{note}</p>
        </section>
      )}
    </>
  )
}
