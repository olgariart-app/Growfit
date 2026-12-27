import { Info } from '@phosphor-icons/react'
import { Button, Surface, toast } from '@/design'
import { removeExamples, useHasExamples } from './data'
import css from './ExamplesNotice.module.css'

/** Sigue en Inicio mientras quede algún dato de ejemplo: nada inventado puede pasar por real. */
export function ExamplesNotice() {
  if (!useHasExamples()) return null

  const remove = () =>
    void removeExamples().then(
      () => toast.success('Listo. Empiezas de cero'),
      () => toast.error('No se han podido borrar los ejemplos.'),
    )

  return (
    <Surface className={css.notice} role="note">
      <Info size={26} weight="fill" aria-hidden="true" />
      <div>
        <strong>Estos son datos de ejemplo</strong>
        <p>Sirven para ver cada menú lleno. Al borrarlos, lo que hayas apuntado tú se queda.</p>
      </div>
      <Button block onClick={remove}>
        Borrarlos y empezar de cero
      </Button>
    </Surface>
  )
}
