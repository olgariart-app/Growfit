import { Copy, PencilSimple, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, ListGroup, ListRow, Sheet, TextField, toast } from '@/design'
import { useExercises } from '@/features/exercises/data'
import { duplicateRoutine } from '../data'
import { automaticTint } from '../domain/zones'
import type { RoutineEditor } from '../useRoutineEditor'
import { ColorPicker } from './ColorPicker'
import { DeleteRoutineDialog } from './DeleteRoutineDialog'
import { WeekdayPicker } from './WeekdayPicker'
import css from './Routines.module.css'

function RenameForm({ initial, onDone }: { initial: string; onDone: (name: string) => void }) {
  const [name, setName] = useState(initial)
  return (
    <form
      className={css.stack}
      onSubmit={(event) => {
        event.preventDefault()
        onDone(name.trim())
      }}
    >
      <TextField label="Nombre" value={name} maxLength={50} required onChange={(event) => setName(event.target.value)} />
      <Button type="submit" block disabled={!name.trim()}>
        Aceptar
      </Button>
    </form>
  )
}

/** Los tres puntos: color, días, nombre, duplicar y eliminar. */
export function RoutineOptions({ editor, open, onClose }: { editor: RoutineEditor; open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const exercises = useExercises()
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null)
  const { routine, weekdays, change, toggleDay } = editor
  const show = (next: typeof dialog) => {
    onClose()
    setDialog(next)
  }

  const duplicate = async () => {
    try {
      const id = await duplicateRoutine(routine)
      onClose()
      toast.success(routine.activity ? 'Actividad duplicada' : 'Rutina duplicada')
      void navigate(`/entrenamientos/rutina/${id}`, { replace: true })
    } catch {
      toast.error('No se ha podido duplicar.')
    }
  }

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Opciones">
        <section className={css.block}>
          <div>
            <h2>Color</h2>
            <p className={css.small}>
              {routine.activity ? 'En automático, según la actividad.' : 'En automático, según el músculo que más trabaja.'} Si eliges uno, esta
              ventana también lo tendrá de fondo.
            </p>
          </div>
          {exercises && (
            <ColorPicker
              label="Color"
              value={routine.tint}
              automatic={{ tint: automaticTint(routine, exercises.map), shade: 0 }}
              onChange={(tint) => change(() => ({ tint }))}
            />
          )}
        </section>
        <WeekdayPicker routineId={routine.id} value={weekdays} onToggle={toggleDay} />
        <ListGroup title={routine.activity ? 'Actividad' : 'Rutina'}>
          <ListRow icon={<PencilSimple size={22} />} label="Cambiar el nombre" detail={routine.name} onClick={() => show('rename')} />
          {!editor.isNew && <ListRow icon={<Copy size={22} />} label="Duplicar" onClick={() => void duplicate()} />}
          {!editor.isNew && <ListRow icon={<Trash size={22} />} label="Eliminar" onClick={() => show('delete')} />}
        </ListGroup>
      </Sheet>
      <Sheet open={dialog === 'rename'} onClose={() => setDialog(null)} title="Cambiar el nombre">
        <RenameForm
          initial={routine.name}
          onDone={(name) => {
            change(() => ({ name }))
            setDialog(null)
          }}
        />
      </Sheet>
      <DeleteRoutineDialog routine={dialog === 'delete' ? routine : null} onDeleted={editor.leave} onCancel={() => setDialog(null)} />
    </>
  )
}
