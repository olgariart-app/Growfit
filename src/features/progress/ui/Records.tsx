import { Trophy } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { WeightUnit } from '@/core/db/schema'
import { formatDay, fromDayKey } from '@/core/lib/dates'
import { Surface } from '@/design'
import { recordText } from '@/features/session/ui/recordText'
import type { PeriodRecord } from '../domain/evolution'
import css from './Evolution.module.css'

export function Records({ records, unit }: { records: PeriodRecord[]; unit: WeightUnit }) {
  return (
    <Surface className={css.card}>
      <h2>Récords</h2>
      {records.length === 0 ? (
        <p className={css.note}>Ninguno en este periodo. Aparecen al superar tu mejor peso, repeticiones o tiempo en un ejercicio.</p>
      ) : (
        <ul className={css.records}>
          {records.map((record) => (
            <li key={record.exerciseId}>
              <Link to={`/entrenamientos/sesiones/${record.sessionId}`}>
                <Trophy size={26} weight="fill" aria-hidden="true" />
                <span>
                  <strong>{record.name}</strong>
                  <small>{recordText(record, unit)}</small>
                </span>
                <time dateTime={record.day}>{formatDay(fromDayKey(record.day))}</time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Surface>
  )
}
