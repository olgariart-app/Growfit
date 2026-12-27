import { Button, ConfirmDialog } from '@/design'
import type { RoutineEditor } from '../useRoutineEditor'

export function SaveButton({ editor }: { editor: RoutineEditor }) {
  return (
    <Button block onClick={() => void editor.accept()}>
      Guardar cambios
    </Button>
  )
}

/** Sale al volver, también con el gesto del iPhone, si queda algo por guardar. */
export function LeaveDialog({ editor }: { editor: RoutineEditor }) {
  return (
    <ConfirmDialog
      open={editor.asking}
      title="¿Guardar los cambios?"
      message={<p>Has cambiado {editor.routine.name} y todavía no está guardado.</p>}
      confirmLabel="Guardar"
      onConfirm={() => void editor.saveAndGo()}
      other={{ label: 'Descartar', onClick: editor.discardAndGo }}
      onCancel={editor.stay}
    />
  )
}
