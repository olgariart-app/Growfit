import type { Session } from '@/core/db/schema'
import { daysAgo } from '@/core/lib/dates'
import { plural, whole } from '@/core/lib/labels'
import { ListRow } from '@/design'
import { formatMeters } from '@/features/activities/domain/activities'
import { sessionMinutes, sessionSets } from '../domain/session'

/** Filas que abren el resumen de cada sesión terminada. */
export function SessionRows({ sessions, now }: { sessions: Session[]; now?: Date }) {
  return sessions.map((session) => (
    <ListRow
      key={session.id}
      label={session.title}
      detail={[
        now && daysAgo(session.day, now),
        `${whole.format(sessionMinutes(session))} min`,
        session.activity
          ? session.activity.meters && formatMeters(session.activity.meters, session.activity.kind)
          : plural(sessionSets(session), 'serie', 'series'),
      ]
        .filter(Boolean)
        .join(', ')}
      to={`/entrenamientos/sesiones/${session.id}`}
    />
  ))
}
