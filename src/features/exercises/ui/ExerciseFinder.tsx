import { CaretRight, MagnifyingGlass, Plus, SlidersHorizontal } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import {
  MUSCLE_GROUPS,
  type Difficulty,
  type Equipment,
  type Exercise,
  type ExerciseRole,
  type Level,
  type MuscleGroup,
} from '@/core/db/schema'
import { difficultyNames, equipmentNames, levelNames, muscleNames, plural, roleNames } from '@/core/lib/labels'
import { IconButton, SingleChips } from '@/design'
import { byRole, filterExercises, NO_FILTERS, type Filters } from '../domain/library'
import { ExerciseThumb } from './ExerciseArt'
import css from './Exercises.module.css'

const options = <T extends string>(names: Record<T, string>) =>
  (Object.entries(names) as [T, string][]).map(([value, label]) => ({ value, label }))

const muscleOptions = MUSCLE_GROUPS.map((value) => ({ value, label: muscleNames[value] }))
const difficultyOptions = ([1, 2, 3] as Difficulty[]).map((value) => ({ value, label: difficultyNames[value] }))

const groupTitles: Record<ExerciseRole, string> = {
  main: 'Principales',
  accessory: 'Complementarios',
  isolation: 'Aislamiento',
  cardio: 'Cardio',
}

interface ExerciseFinderProps {
  exercises: Exercise[]
  onSelect: (exercise: Exercise) => void
  initialMuscle?: MuscleGroup
  /** En un selector se añade; en la biblioteca se abre la ficha. */
  action?: 'open' | 'add'
}

/** La biblioteca conserva la búsqueda al volver de una ficha. Los selectores empiezan siempre limpios. */
let libraryFilters = NO_FILTERS

/** Buscador con filtros. Lo comparten la biblioteca y todos los selectores de ejercicio. */
export function ExerciseFinder({ exercises, onSelect, initialMuscle, action = 'open' }: ExerciseFinderProps) {
  const [filters, setFilters] = useState<Filters>(() =>
    action === 'open' ? libraryFilters : { ...NO_FILTERS, muscle: initialMuscle ?? null },
  )
  const [expanded, setExpanded] = useState(false)
  const found = useMemo(() => filterExercises(exercises, filters), [exercises, filters])
  const set = (changes: Partial<Filters>) => {
    const next = { ...filters, ...changes }
    if (action === 'open') libraryFilters = next
    setFilters(next)
  }
  const active = [filters.role, filters.equipment, filters.difficulty, filters.level].filter(Boolean).length

  return (
    <div className={css.finder}>
      <div className={css.search}>
        <label className={css.searchBox}>
          <MagnifyingGlass size={20} aria-hidden="true" />
          <span className="sr-only">Buscar ejercicio</span>
          <input
            type="search"
            enterKeyHint="search"
            placeholder="Buscar"
            value={filters.text}
            onChange={(event) => set({ text: event.target.value })}
          />
        </label>
        <IconButton
          label={active ? `Filtros, ${plural(active, 'activo', 'activos')}` : 'Filtros'}
          aria-expanded={expanded}
          className={css.filterButton}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal size={22} />
          {active > 0 && <span className={css.count}>{active}</span>}
        </IconButton>
      </div>

      <SingleChips<MuscleGroup>
        label="Músculo"
        scroll
        clearable
        options={muscleOptions}
        value={filters.muscle}
        onChange={(muscle) => set({ muscle })}
      />

      {expanded && (
        <div className={css.filters}>
          <div>
            <h3>Tipo</h3>
            <SingleChips<ExerciseRole>
              label="Tipo"
              clearable
              options={options(roleNames)}
              value={filters.role}
              onChange={(role) => set({ role })}
            />
          </div>
          <div>
            <h3>Material</h3>
            <SingleChips<Equipment>
              label="Material"
              clearable
              options={options(equipmentNames)}
              value={filters.equipment}
              onChange={(equipment) => set({ equipment })}
            />
          </div>
          <div>
            <h3>Dificultad</h3>
            <SingleChips<Difficulty>
              label="Dificultad"
              clearable
              options={difficultyOptions}
              value={filters.difficulty}
              onChange={(difficulty) => set({ difficulty })}
            />
          </div>
          <div>
            <h3>Recomendados para tu nivel</h3>
            <SingleChips<Level>
              label="Nivel de experiencia"
              clearable
              options={options(levelNames)}
              value={filters.level}
              onChange={(level) => set({ level })}
            />
          </div>
        </div>
      )}

      {found.length === 0 && <p className={css.empty}>No hay ejercicios con esos filtros.</p>}
      {byRole(found).map(({ role, exercises: group }) => (
        <section key={role} className={css.group}>
          <h3>{groupTitles[role]}</h3>
          <ul>
            {group.map((exercise) => (
              <li key={exercise.id}>
                <button type="button" className={css.item} onClick={() => onSelect(exercise)}>
                  <ExerciseThumb exercise={exercise} />
                  <span className={css.itemText}>
                    <strong>{exercise.name}</strong>
                    <span>
                      {muscleNames[exercise.primaryMuscle]}, {equipmentNames[exercise.equipment].toLowerCase()}. Dificultad{' '}
                      {difficultyNames[exercise.difficulty].toLowerCase()}
                    </span>
                  </span>
                  {action === 'add' ? (
                    <Plus size={18} weight="bold" className={css.caret} aria-hidden="true" />
                  ) : (
                    <CaretRight size={16} weight="bold" className={css.caret} aria-hidden="true" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
