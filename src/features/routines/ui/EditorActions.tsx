import { Button, ConfirmDialog } from '@/design'
import type { RoutineEditor } from '../useRoutineEditor'

export function SaveButton({ editor }: { editor: RoutineEditor }) {
  return (
    <Button block onClick={() => void editor.accept()}>
      {editor.isNew ? 'Guardar rutina' : 'Guardar cambios'}
    </Button>
  )
}

/** Sale al volver, también con el gesto del iPhone, si queda algo por guardar. */
export function LeaveDialog({ editor }: { editor: RoutineEditor }) {
  if (editor.isNew) {
    return (
      <ConfirmDialog
        open={editor.asking}
        title="¿Descartar la rutina nueva?"
        message={<p>Si vuelves atrás, {editor.routine.name} no se guardará.</p>}
        confirmLabel="Descartar"
        danger
        onConfirm={editor.discardAndGo}
        other={{ label: 'Seguir', onClick: editor.stay }}
        onCancel={editor.stay}
      />
    )
  }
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
