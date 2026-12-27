import { useState } from 'react'
import { Button, ListGroup, ListRow } from '@/design'
import css from './Weight.module.css'

interface RecentListProps {
  title: string
  note?: string
  /** De la más reciente a la más antigua. */
  rows: { id: string; label: string; detail?: string; onClick?: () => void }[]
}

const RECENT = 6

/** Con meses de registros, primero los últimos. */
export function RecentList({ title, note, rows }: RecentListProps) {
  const [all, setAll] = useState(false)
  if (rows.length === 0) return null
  return (
    <div className={css.recent}>
      <ListGroup title={title} note={note}>
        {(all ? rows : rows.slice(0, RECENT)).map(({ id, ...row }) => (
          <ListRow key={id} {...row} />
        ))}
      </ListGroup>
      {!all && rows.length > RECENT && (
        <Button variant="soft" size="compact" onClick={() => setAll(true)}>
          Ver los {rows.length}
        </Button>
      )}
    </div>
  )
}
