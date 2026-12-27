import { Sheet } from '@/design'
import css from './Profile.module.css'

const external = { target: '_blank', rel: 'noreferrer' }

/** La licencia CC BY-SA obliga a mostrar autoría, licencia y cambios. No quitar mientras se usen los dibujos. */
export function CreditsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Ilustraciones">
      <div className={css.credits}>
        <p>
          Los dibujos de los ejercicios son una adaptación de{' '}
          <a href="https://github.com/bryllim/workout-guide" {...external}>
            Workout Guide
          </a>
          , de Bryl Lim, basada en el trabajo de{' '}
          <a href="https://github.com/everkinetic/data" {...external}>
            Everkinetic
          </a>
          .
        </p>
        <p>
          Se usan y se comparten con la licencia{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" {...external}>
            Creative Commons Atribución-CompartirIgual 4.0
          </a>
          .
        </p>
        <p>
          Las siluetas del mapa muscular son una adaptación de{' '}
          <a href="https://github.com/HichamELBSI/react-native-body-highlighter" {...external}>
            react-native-body-highlighter
          </a>
          , copyright (c) 2022 ELABBASSI Hicham, con licencia MIT.
        </p>
        <p className={css.notice}>
          Cambios: selección de ejercicios y posturas, simplificación de los trazos, encuadre y color según el tema.
        </p>
      </div>
    </Sheet>
  )
}
