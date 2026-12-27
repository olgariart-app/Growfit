import { Play } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import {
  Button,
  CheckToggle,
  ConfirmDialog,
  ProgressBar,
  ProgressRing,
  Screen,
  SegmentedControl,
  Sheet,
  Stepper,
  Switch,
  toast,
} from '@/design'
import css from './Settings.module.css'

const colors = [
  ['Blanco roto', '--surface'],
  ['Gris perla', '--ground-deep'],
  ['Salvia', '--sage'],
  ['Vegetal', '--green'],
  ['Azul grisáceo', '--blue'],
  ['Terracota', '--clay'],
  ['Arcilla clara', '--clay-soft'],
  ['Grafito', '--ink'],
] as const

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={css.stack}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

/** Permite revisar los componentes en un teléfono real antes de que las fases siguientes los usen. */
export function DesignGalleryScreen() {
  const [weight, setWeight] = useState(40)
  const [done, setDone] = useState(false)
  const [on, setOn] = useState(true)
  const [progress, setProgress] = useState<'0.25' | '0.6' | '1'>('0.6')
  const [sheet, setSheet] = useState(false)
  const [dialog, setDialog] = useState(false)

  return (
    <Screen
      title="Muestrario"
      subtitle="Son piezas de prueba para ver y tocar. Nada de lo que cambies aquí se guarda."
      back="/ajustes"
    >
      <Group title="Botones">
        <Button block icon={<Play size={18} weight="fill" />} onClick={() => toast.success('Botón principal')}>
          Principal
        </Button>
        <div className={css.row}>
          <Button variant="secondary" onClick={() => toast.success('Botón secundario')}>
            Secundario
          </Button>
          <Button variant="danger" onClick={() => setDialog(true)}>
            Delicado
          </Button>
        </div>
      </Group>

      <Group title="Controles">
        <div className={css.row}>
          <Stepper label="peso" value={weight} onChange={setWeight} step={2.5} max={300} unit="kg" />
          <CheckToggle label="Serie completada" checked={done} onChange={setDone} />
          <Switch label="Interruptor de ejemplo" checked={on} onChange={setOn} />
        </div>
      </Group>

      <Group title="Progreso">
        <SegmentedControl
          label="Progreso de ejemplo"
          options={[
            { value: '0.25', label: '25 %' },
            { value: '0.6', label: '60 %' },
            { value: '1', label: '100 %' },
          ]}
          value={progress}
          onChange={setProgress}
        />
        <ProgressBar label="Barra de ejemplo" value={Number(progress)} />
        <ProgressRing label="Anillo de ejemplo" value={Number(progress)} />
      </Group>

      <Group title="Paneles">
        <Button variant="secondary" block onClick={() => setSheet(true)}>
          Abrir panel inferior
        </Button>
      </Group>

      <Group title="Colores">
        <ul className={css.swatches}>
          {colors.map(([name, token]) => (
            <li key={token}>
              <span style={{ background: `var(${token})` }} />
              {name}
            </li>
          ))}
        </ul>
      </Group>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Panel inferior">
        <p className={css.notice}>Arrástralo hacia abajo desde la cabecera, toca fuera o usa el botón para cerrarlo.</p>
        <Button block onClick={() => setSheet(false)}>
          Entendido
        </Button>
      </Sheet>
      <ConfirmDialog
        open={dialog}
        title="Ventana de confirmación"
        message={<p>Aparece solo antes de una acción que no se puede deshacer.</p>}
        confirmLabel="De acuerdo"
        danger
        onConfirm={() => setDialog(false)}
        onCancel={() => setDialog(false)}
      />
    </Screen>
  )
}
