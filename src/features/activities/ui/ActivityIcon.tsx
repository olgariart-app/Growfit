import {
  Basketball,
  HandFist,
  Medal,
  Mountains,
  MusicNotes,
  PersonSimpleBike,
  PersonSimpleHike,
  PersonSimpleRun,
  PersonSimpleSki,
  PersonSimpleSwim,
  PersonSimpleTaiChi,
  PersonSimpleWalk,
  Racquet,
  SoccerBall,
  TennisBall,
  Volleyball,
  type Icon,
} from '@phosphor-icons/react'
import type { ActivityKind } from '@/core/db/schema'

const icons: Record<ActivityKind, Icon> = {
  swimming: PersonSimpleSwim,
  hiking: PersonSimpleHike,
  running: PersonSimpleRun,
  walking: PersonSimpleWalk,
  cycling: PersonSimpleBike,
  skiing: PersonSimpleSki,
  volleyball: Volleyball,
  padel: Racquet,
  tennis: TennisBall,
  football: SoccerBall,
  basketball: Basketball,
  climbing: Mountains,
  martialArts: HandFist,
  yoga: PersonSimpleTaiChi,
  dance: MusicNotes,
  other: Medal,
}

export function ActivityIcon({ kind, size = 28 }: { kind: ActivityKind; size?: number }) {
  const KindIcon = icons[kind]
  return <KindIcon size={size} weight="bold" aria-hidden="true" />
}
