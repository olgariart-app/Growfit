import { DotsSixVertical } from '@phosphor-icons/react'
import { Reorder, useDragControls } from 'motion/react'
import { useEffect, useState } from 'react'
import type { RoutineExercise, WeightUnit } from '@/core/db/schema'
import { mechanicName, muscleNames } from '@/core/lib/labels'
import { formatWeight } from '@/core/lib/units'
import type { ExerciseMap } from '@/features/exercises/data'
import { ExerciseThumb } from '@/features/exercises/ui/ExerciseArt'
import css from './Routines.module.css'

interface RowProps {
  item: RoutineExercise
  unit: WeightUnit
  weightKg: number
  exercises: ExerciseMap
  onOpen: () => void
  onDrop: () => void
}

function Row({ item, unit, weightKg, exercises, onOpen, onDrop }: RowProps) {
  const controls = useDragControls()
  const exercise = exercises.get(item.exerciseId)
  return (
    <Reorder.Item
      value={item}
      className={css.item}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      whileDrag={{ scale: 1.02, zIndex: 2, boxShadow: '0 18px 34px -14px rgb(0 0 0 / 0.45)' }}
    >
      <button type="button" className={css.itemMain} onClick={onOpen}>
        <ExerciseThumb exercise={exercise} />
        <span className={css.itemText}>
          <strong>{exercise?.name ?? 'Ejercicio borrado'}</strong>
          {exercise && (
            <span>
              {weightKg > 0 && <b>{formatWeight(weightKg, unit)}</b>}
              <span>
                {mechanicName(exercise)}
                {exercise.role !== 'cardio' && `, ${muscleNames[exercise.primaryMuscle].toLowerCase()}`}
              </span>
              {item.dropSet && <i>Drop set</i>}
            </span>
          )}
        </span>
      </button>
      {/* Con teclado se reordena desde el panel del ejercicio, con «Subir» y «Bajar». */}
      <span className={css.handle} onPointerDown={(event) => controls.start(event)} aria-hidden="true">
        <DotsSixVertical size={24} weight="bold" />
      </span>
    </Reorder.Item>
  )
}

interface RoutineItemsProps {
  items: RoutineExercise[]
  unit: WeightUnit
  /** Peso actual de cada uno. */
  weightOf: (item: RoutineExercise) => number
  exercises: ExerciseMap
  onOpen: (id: string) => void
  onReorder: (ids: string[]) => void
}

export function RoutineItems({ items, unit, weightOf, exercises, onOpen, onReorder }: RoutineItemsProps) {
  // Mientras se arrastra manda el orden local; al soltar se guarda.
  const [order, setOrder] = useState(items)
  useEffect(() => setOrder(items), [items])

  return (
    <Reorder.Group axis="y" values={order} onReorder={setOrder} className={css.items}>
      {order.map((item) => (
        <Row
          key={item.id}
          item={item}
          unit={unit}
          weightKg={weightOf(item)}
          exercises={exercises}
          onOpen={() => onOpen(item.id)}
          onDrop={() => onReorder(order.map(({ id }) => id))}
        />
      ))}
    </Reorder.Group>
  )
}
