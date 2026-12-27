import { ArrowDown, ArrowsLeftRight, ArrowUp, Info, Trash } from '@phosphor-icons/react'
import { Link } from 'react-router'
import type { Exercise, RoutineExercise, WeightUnit } from '@/core/db/schema'
import { displayWeight, fromUnit, weightStep } from '@/core/lib/units'
import { Button, Sheet, Stepper } from '@/design'
import { workRange } from '@/features/session/domain/suggest'
import css from './Routines.module.css'

interface RoutineItemSheetProps {
  item: RoutineExercise | undefined
  exercise: Exercise | undefined
  unit: WeightUnit
  position: { first: boolean; last: boolean }
  onChange: (changes: Partial<RoutineExercise>) => void
  onMove: (step: -1 | 1) => void
  onSwap: () => void
  onRemove: () => void
  onClose: () => void
}

function raiseText(item: RoutineExercise) {
  const { min, once, twice } = workRange(item)
  const when = once === twice ? `al completar ${once} en todas las series` : `al completar ${once} en todas las series, o ${twice} dos sesiones seguidas`
  return `Te propondremos subir de peso ${when}. Después, lo normal es volver a unas ${min}.`
}

function Fields({ item, exercise, unit, onChange }: { item: RoutineExercise; exercise: Exercise } & Pick<RoutineItemSheetProps, 'unit' | 'onChange'>) {
  const weighted = exercise.measure === 'load' || exercise.measure === 'assisted'
  const timed = item.seconds > 0
  return (
    <div className={css.fields}>
      <div>
        <span>Series</span>
        <Stepper label="series" value={item.sets} min={1} max={12} onChange={(sets) => onChange({ sets })} />
      </div>
      {exercise.measure === 'load' && (
        <div>
          <span>
            Calentamiento
            <small>No cuenta en tus cifras</small>
          </span>
          <Stepper
            label="series de calentamiento"
            value={item.warmupSets}
            max={3}
            onChange={(warmupSets) => onChange({ warmupSets })}
          />
        </div>
      )}
      {timed ? (
        <div>
          <span>Tiempo</span>
          {exercise.measure === 'cardio' ? (
            <Stepper
              label="minutos"
              unit="min"
              value={Math.round(item.seconds / 60)}
              min={1}
              max={180}
              onChange={(minutes) => onChange({ seconds: minutes * 60 })}
            />
          ) : (
            <Stepper
              label="segundos"
              unit="s"
              step={5}
              min={5}
              max={600}
              value={item.seconds}
              onChange={(seconds) => onChange({ seconds })}
            />
          )}
        </div>
      ) : (
        <>
          <div>
            <span>Repeticiones, de</span>
            <Stepper
              label="repeticiones mínimas"
              value={item.repsMin}
              min={1}
              max={50}
              onChange={(repsMin) => onChange({ repsMin, repsMax: Math.max(repsMin, item.repsMax) })}
            />
          </div>
          <div>
            <span>a</span>
            <Stepper
              label="repeticiones máximas"
              value={item.repsMax}
              min={1}
              max={50}
              onChange={(repsMax) => onChange({ repsMax, repsMin: Math.min(repsMax, item.repsMin) })}
            />
          </div>
          {weighted && <p className={css.small}>{raiseText(item)}</p>}
        </>
      )}
      {weighted && (
        <div>
          <span>
            {exercise.measure === 'assisted' ? 'Ayuda de partida' : 'Peso de referencia'}
            <small>{exercise.equipment === 'dumbbell' ? 'El de una mancuerna' : 'Para la primera vez'}</small>
          </span>
          <Stepper
            label="peso"
            unit={unit}
            value={displayWeight(item.weightKg, unit)}
            step={weightStep(exercise.equipment, item.weightKg, unit)}
            max={1000}
            onChange={(value) => onChange({ weightKg: fromUnit(value, unit) })}
          />
        </div>
      )}
      <div>
        <span>Descanso</span>
        <Stepper
          label="descanso"
          unit="s"
          step={15}
          max={600}
          value={item.restSeconds}
          onChange={(restSeconds) => onChange({ restSeconds })}
        />
      </div>
    </div>
  )
}

export function RoutineItemSheet({ item, exercise, unit, position, onChange, onMove, onSwap, onRemove, onClose }: RoutineItemSheetProps) {
  return (
    <Sheet open={item !== undefined && exercise !== undefined} onClose={onClose} title={exercise?.name ?? ''}>
      {item && exercise && (
        <>
          {item.reason && <p className={css.reason}>{item.reason}</p>}
          <Fields item={item} exercise={exercise} unit={unit} onChange={onChange} />
          <div className={css.actions}>
            <Button variant="secondary" size="compact" icon={<ArrowUp size={18} />} disabled={position.first} onClick={() => onMove(-1)}>
              Subir
            </Button>
            <Button variant="secondary" size="compact" icon={<ArrowDown size={18} />} disabled={position.last} onClick={() => onMove(1)}>
              Bajar
            </Button>
            <Button variant="secondary" size="compact" icon={<ArrowsLeftRight size={18} />} onClick={onSwap}>
              Cambiar
            </Button>
            <Button variant="secondary" size="compact" icon={<Trash size={18} />} onClick={onRemove}>
              Quitar
            </Button>
          </div>
          <Link to={`/entrenamientos/ejercicios/${exercise.id}`} className={css.link}>
            <Info size={20} aria-hidden="true" />
            Ver técnica e historial
          </Link>
        </>
      )}
    </Sheet>
  )
}
