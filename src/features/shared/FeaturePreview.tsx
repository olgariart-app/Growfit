import type { Icon } from '@phosphor-icons/react'
import { Disclosure, IconTile, Tag, type TileTone } from '@/design'
import css from './FeaturePreview.module.css'

export interface PlannedFeature {
  icon: Icon
  tone: TileTone
  title: string
  summary: string
  details: string[]
}

interface FeaturePreviewProps {
  phase: number
  intro: string
  features: PlannedFeature[]
}

/** Señala sin ambigüedad lo que todavía no existe. Cada fase sustituye su lista por la función real. */
export function FeaturePreview({ phase, intro, features }: FeaturePreviewProps) {
  return (
    <section className={css.section}>
      <div className={css.intro}>
        <Tag>Llega en la fase {phase}</Tag>
        <p>{intro}</p>
      </div>
      <ul className={css.list}>
        {features.map(({ icon: FeatureIcon, tone, title, summary, details }) => (
          <li key={title}>
            <Disclosure
              header={
                <span className={css.header}>
                  <IconTile tone={tone}>
                    <FeatureIcon size={22} weight="duotone" />
                  </IconTile>
                  <span>
                    <span className={css.title}>{title}</span>
                    <span className={css.summary}>{summary}</span>
                  </span>
                </span>
              }
            >
              <ul className={css.details}>
                {details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </Disclosure>
          </li>
        ))}
      </ul>
    </section>
  )
}
