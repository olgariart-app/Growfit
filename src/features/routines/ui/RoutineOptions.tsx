import { Copy, PencilSimple } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Routine } from '@/core/db/schema'
import { Button, ListGroup, ListRow, Sheet, TextField, toast } from '@/design'
import { duplicateRoutine, updateRoutine } from '../data'
import css from './Routines.module.css'

function RenameForm({ routine, onDone }: { routine: Routine; onDone: () => void }) {
  const [name, setName] = useState(routine.name)
  return (
    <form
      className={css.stack}
      onSubmit={(event) => {
        event.preventDefault()
        updateRoutine(routine.id, () => ({ name: name.trim() })).then(onDone, () => toast.error('No se ha podido guardar el cambio.'))
      }}
    >
      <TextField label="Nombre" value={name} maxLength={50} required onChange={(event) => setName(event.target.value)} />
      <Button type="submit" block disabled={!name.trim()}>
        Guardar
      </Button>
    </form>
  )
}

export function RoutineOptions({ routine, open, onClose }: { routine: Routine; open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const [renaming, setRenaming] = useState(false)

  const duplicate = async () => {
    try {
      const id = await duplicateRoutine(routine.id)
      onClose()
      if (id) navigate(`/entrenamientos/rutina/${id}`, { replace: true })
      toast.success(routine.activity ? 'Actividad duplicada' : 'Rutina duplicada')
    } catch {
      toast.error('No se ha podido duplicar.')
    }
  }

  return (
    <>
      <Sheet open={open} onClose={onClose} title={routine.name}>
        <ListGroup title="Opciones">
          <ListRow
            icon={<PencilSimple size={22} />}
            label="Cambiar el nombre"
            onClick={() => {
              onClose()
              setRenaming(true)
            }}
          />
          <ListRow icon={<Copy size={22} />} label="Duplicar" onClick={() => void duplicate()} />
        </ListGroup>
      </Sheet>
      <Sheet open={renaming} onClose={() => setRenaming(false)} title="Cambiar el nombre">
        <RenameForm routine={routine} onDone={() => setRenaming(false)} />
      </Sheet>
    </>
  )
}
