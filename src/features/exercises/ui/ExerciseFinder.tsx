import { MagnifyingGlass, Plus, SlidersHorizontal } from '@phosphor-icons/react'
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
import { ExerciseRows } from './ExerciseRows'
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
  /** Ids ya añadidos, para marcarlos. */
  selected?: string[]
  /** Si se indica, ofrece crear uno propio con lo que se estaba buscando. */
  onCreate?: (name: string, muscle: MuscleGroup | null) => void
}

/** La biblioteca conserva la búsqueda al volver de una ficha. Los selectores empiezan siempre limpios. */
let libraryFilters = NO_FILTERS

/** Buscador con filtros. Lo comparten la biblioteca y todos los selectores de ejercicio. */
export function ExerciseFinder({ exercises, onSelect, initialMuscle, action = 'open', selected, onCreate }: ExerciseFinderProps) {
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
      {onCreate && (
        <button type="button" className={css.create} onClick={() => onCreate(filters.text.trim(), filters.muscle)}>
          <Plus size={20} weight="bold" aria-hidden="true" />
          <span>
            <strong>Crear ejercicio propio</strong>
            <span>{found.length === 0 && filters.text.trim() ? `Con el nombre «${filters.text.trim()}»` : 'Si el tuyo no está en la lista'}</span>
          </span>
        </button>
      )}
      {byRole(found).map(({ role, exercises: group }) => (
        <section key={role} className={css.group}>
          <h3>{groupTitles[role]}</h3>
          <ExerciseRows exercises={group} action={action} selected={selected} onSelect={onSelect} />
        </section>
      ))}
    </div>
  )
}
