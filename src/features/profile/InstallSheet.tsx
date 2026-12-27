import { Export, House, PlusSquare, type Icon } from '@phosphor-icons/react'
import { isIOS } from '@/core/pwa/platform'
import { IconTile, Sheet } from '@/design'
import css from './Profile.module.css'

const steps: { icon: Icon; title: string; detail: string }[] = [
  { icon: Export, title: 'Toca Compartir', detail: 'En Safari. Si no lo ves, está dentro del botón de los tres puntos.' },
  { icon: PlusSquare, title: 'Elige «Añadir a pantalla de inicio»', detail: 'Quizá tengas que bajar en la lista.' },
  { icon: House, title: 'Toca Añadir y abre Growfit desde su icono', detail: 'Se verá a pantalla completa y funcionará sin conexión.' },
]

export function InstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Instalar en tu iPhone">
      {!isIOS() && <p className={css.notice}>Abre esta misma página en Safari, en tu iPhone, y sigue estos pasos.</p>}
      <ol className={css.steps}>
        {steps.map(({ icon: StepIcon, title, detail }) => (
          <li key={title}>
            <IconTile tone="violet">
              <StepIcon size={22} weight="duotone" />
            </IconTile>
            <div>
              <strong>{title}</strong>
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className={css.notice}>
        Instálala antes de empezar a registrar datos: el iPhone guarda por separado lo que haces en Safari y lo que
        haces en la app instalada.
      </p>
    </Sheet>
  )
}
