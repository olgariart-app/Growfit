import type { Routine } from '@/core/db/schema'
import { ConfirmDialog, toast } from '@/design'
import { deleteRoutine } from '../data'

interface DeleteRoutineDialogProps {
  /** La rutina que se va a eliminar, o `null` si el aviso está cerrado. */
  routine: Routine | null
  onDeleted: () => void
  onCancel: () => void
}

export function DeleteRoutineDialog({ routine, onDeleted, onCancel }: DeleteRoutineDialogProps) {
  const remove = async () => {
    if (!routine) return
    try {
      await deleteRoutine(routine.id)
      onDeleted()
      toast.success(routine.activity ? 'Actividad eliminada' : 'Rutina eliminada')
    } catch {
      toast.error('No se ha podido eliminar.')
    }
  }
  return (
    <ConfirmDialog
      open={routine !== null}
      title={`¿Eliminar ${routine?.name ?? ''}?`}
      message={<p>Saldrá también del calendario. Las sesiones que ya hiciste con ella se conservan.</p>}
      confirmLabel="Eliminar"
      danger
      onConfirm={() => void remove()}
      onCancel={onCancel}
    />
  )
}
